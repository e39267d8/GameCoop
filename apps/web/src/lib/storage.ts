import fs from "node:fs";
import path from "node:path";
import { zipSync } from "fflate";

const TEXT_EXTENSIONS = new Set([
  ".html",
  ".htm",
  ".js",
  ".mjs",
  ".cjs",
  ".ts",
  ".jsx",
  ".tsx",
  ".css",
  ".json",
  ".md",
  ".txt",
  ".svg",
  ".xml",
  ".glsl",
  ".vert",
  ".frag",
]);

const MAX_VIEWABLE_FILE_BYTES = 512 * 1024; // 512KB per file in viewer
export const INLINE_PROMPT_LIMIT_BYTES = 100 * 1024; // 100KB playbook threshold

export interface GameFileEntry {
  relPath: string; // posix style, e.g. "index.html" or "js/main.js"
  sizeBytes: number;
  isText: boolean;
}

function getStorageRoot(): string {
  const configured = process.env.GAMES_STORAGE_DIR;
  if (configured && path.isAbsolute(configured)) {
    return configured;
  }
  // Support running from apps/web or monorepo root
  const candidates = [
    configured ? path.resolve(process.cwd(), configured) : "",
    path.resolve(process.cwd(), "storage/games"),
    path.resolve(process.cwd(), "../../storage/games"),
  ].filter(Boolean);

  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return path.resolve(process.cwd(), "../../storage/games");
}

function resolveVersionDir(gameId: number, versionLabel: string): string {
  if (!/^[a-zA-Z0-9._-]+$/.test(versionLabel)) {
    throw new Error("Invalid version label");
  }
  const root = getStorageRoot();
  const dir = path.resolve(root, String(gameId), versionLabel);
  if (!dir.startsWith(root + path.sep)) {
    throw new Error("Path traversal blocked");
  }
  return dir;
}

export function listVersionFiles(
  gameId: number,
  versionLabel: string
): GameFileEntry[] {
  const baseDir = resolveVersionDir(gameId, versionLabel);
  if (!fs.existsSync(baseDir)) return [];

  const results: GameFileEntry[] = [];

  function walk(currentDir: string, prefix: string) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name.startsWith(".")) continue;
      const fullPath = path.join(currentDir, entry.name);
      const relPath = prefix ? `${prefix}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        walk(fullPath, relPath);
      } else if (entry.isFile()) {
        const stat = fs.statSync(fullPath);
        const ext = path.extname(entry.name).toLowerCase();
        results.push({
          relPath,
          sizeBytes: stat.size,
          isText: TEXT_EXTENSIONS.has(ext),
        });
      }
    }
  }

  walk(baseDir, "");

  // Put index.html first, then alphabetical
  results.sort((a, b) => {
    if (a.relPath === "index.html") return -1;
    if (b.relPath === "index.html") return 1;
    return a.relPath.localeCompare(b.relPath);
  });

  return results;
}

export function readVersionTextFile(
  gameId: number,
  versionLabel: string,
  relPath: string
): { content: string; truncated: boolean; isBinary: boolean } | null {
  const baseDir = resolveVersionDir(gameId, versionLabel);
  const safeRel = relPath.replace(/^\/+/, "");
  const fullPath = path.resolve(baseDir, safeRel);
  if (!fullPath.startsWith(baseDir + path.sep)) {
    return null;
  }
  if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
    return null;
  }

  const ext = path.extname(fullPath).toLowerCase();
  if (!TEXT_EXTENSIONS.has(ext)) {
    return { content: "", truncated: false, isBinary: true };
  }

  const stat = fs.statSync(fullPath);
  if (stat.size > MAX_VIEWABLE_FILE_BYTES) {
    const fd = fs.openSync(fullPath, "r");
    const buf = Buffer.alloc(MAX_VIEWABLE_FILE_BYTES);
    fs.readSync(fd, buf, 0, MAX_VIEWABLE_FILE_BYTES, 0);
    fs.closeSync(fd);
    return {
      content: buf.toString("utf-8"),
      truncated: true,
      isBinary: false,
    };
  }

  return {
    content: fs.readFileSync(fullPath, "utf-8"),
    truncated: false,
    isBinary: false,
  };
}

export function getInlineSourceIfEligible(
  gameId: number,
  versionLabel: string
): {
  isSingleSmallFile: boolean;
  totalBytes: number;
  fileCount: number;
  inlineCode: string | null;
} {
  const files = listVersionFiles(gameId, versionLabel);
  const totalBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0);

  if (
    files.length === 1 &&
    files[0].isText &&
    totalBytes <= INLINE_PROMPT_LIMIT_BYTES
  ) {
    const read = readVersionTextFile(gameId, versionLabel, files[0].relPath);
    return {
      isSingleSmallFile: true,
      totalBytes,
      fileCount: 1,
      inlineCode: read?.content ?? null,
    };
  }

  return {
    isSingleSmallFile: false,
    totalBytes,
    fileCount: files.length,
    inlineCode: null,
  };
}

export function buildVersionDownload(
  gameId: number,
  versionLabel: string,
  slug: string,
  forceZip = false
): { buffer: Uint8Array; filename: string; contentType: string } | null {
  const baseDir = resolveVersionDir(gameId, versionLabel);
  const files = listVersionFiles(gameId, versionLabel);
  if (files.length === 0) return null;

  // For single HTML file (when not forcing zip), offer direct HTML download
  if (
    !forceZip &&
    files.length === 1 &&
    files[0].relPath.toLowerCase().endsWith(".html")
  ) {
    const fullPath = path.resolve(baseDir, files[0].relPath);
    return {
      buffer: fs.readFileSync(fullPath),
      filename: `${slug}-${versionLabel}.html`,
      contentType: "text/html; charset=utf-8",
    };
  }

  const zipInput: Record<string, Uint8Array> = {};
  for (const file of files) {
    const fullPath = path.resolve(baseDir, file.relPath);
    zipInput[file.relPath] = new Uint8Array(fs.readFileSync(fullPath));
  }

  const zipped = zipSync(zipInput, { level: 6 });
  return {
    buffer: zipped,
    filename: `${slug}-${versionLabel}.zip`,
    contentType: "application/zip",
  };
}
