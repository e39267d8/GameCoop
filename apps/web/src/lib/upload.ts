import fs from "node:fs";
import path from "node:path";
import { unzipSync } from "fflate";

export const MAX_UPLOAD_BYTES = 50 * 1024 * 1024; // 50MB

const ALLOWED_EXTENSIONS = new Set([
  ".html",
  ".htm",
  ".js",
  ".mjs",
  ".cjs",
  ".css",
  ".json",
  ".svg",
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".ico",
  ".mp3",
  ".wav",
  ".ogg",
  ".m4a",
  ".wasm",
  ".woff",
  ".woff2",
  ".ttf",
  ".otf",
  ".txt",
  ".md",
  ".glsl",
  ".vert",
  ".frag",
  ".glb",
  ".gltf",
  ".bin",
  ".atlas",
  ".fnt",
  ".xml",
]);

const TEXT_SCAN_EXTENSIONS = new Set([
  ".html",
  ".htm",
  ".js",
  ".mjs",
  ".cjs",
  ".css",
  ".json",
  ".txt",
  ".md",
]);

const API_KEY_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "OpenAI / 兼容 API Key", regex: /\bsk-[A-Za-z0-9_-]{20,}\b/ },
  { label: "Anthropic API Key", regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { label: "Google API Key", regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { label: "GitHub Token", regex: /\bgh[pousr]_[0-9A-Za-z]{36}\b/ },
  { label: "AWS Access Key", regex: /\bAKIA[0-9A-Z]{16}\b/ },
];

export interface ScannedPackage {
  files: Map<string, Uint8Array>;
  totalBytes: number;
  fileCount: number;
  externalHosts: string[];
  detectedParentId: number | null;
}

export class UploadValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UploadValidationError";
  }
}

function normalizeRelPath(raw: string): string {
  const unified = raw.replace(/\\/g, "/").replace(/^\/+/, "");
  if (
    !unified ||
    unified.includes("..") ||
    unified.startsWith("/") ||
    /^[a-zA-Z]:/.test(unified)
  ) {
    throw new UploadValidationError(`包含不安全的文件路径：${raw}`);
  }
  return unified;
}

export function scanUploadedFile(
  filename: string,
  buffer: Uint8Array
): ScannedPackage {
  if (buffer.byteLength === 0) {
    throw new UploadValidationError("上传的文件为空");
  }
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw new UploadValidationError("文件超过 50 MB 上限");
  }

  const lowerName = filename.toLowerCase();
  const rawFiles = new Map<string, Uint8Array>();

  if (lowerName.endsWith(".html") || lowerName.endsWith(".htm")) {
    rawFiles.set("index.html", buffer);
  } else if (lowerName.endsWith(".zip")) {
    let entries: Record<string, Uint8Array>;
    try {
      entries = unzipSync(buffer);
    } catch {
      throw new UploadValidationError("无法解压 ZIP 文件，请检查压缩包是否完整");
    }

    const validPaths: Array<{ path: string; data: Uint8Array }> = [];
    for (const [entryPath, data] of Object.entries(entries)) {
      if (entryPath.endsWith("/")) continue; // directory entry
      if (
        entryPath.includes("__MACOSX/") ||
        path.basename(entryPath).startsWith(".")
      ) {
        continue;
      }
      const norm = normalizeRelPath(entryPath);
      validPaths.push({ path: norm, data });
    }

    if (validPaths.length === 0) {
      throw new UploadValidationError("ZIP 压缩包内没有有效文件");
    }

    // If all files share a single top-level folder (e.g. my-game/index.html), unwrap it
    const firstSegs = new Set(validPaths.map((p) => p.path.split("/")[0]));
    const allHaveSubpath = validPaths.every((p) => p.path.includes("/"));
    const stripPrefix =
      firstSegs.size === 1 && allHaveSubpath
        ? `${Array.from(firstSegs)[0]}/`
        : "";

    for (const item of validPaths) {
      const finalPath = stripPrefix
        ? item.path.slice(stripPrefix.length)
        : item.path;
      rawFiles.set(finalPath, item.data);
    }
  } else {
    throw new UploadValidationError("只支持上传单个 .html 文件或 .zip 压缩包");
  }

  // Validate index.html, total extracted size, extension whitelist, API keys, external hosts
  if (!rawFiles.has("index.html")) {
    throw new UploadValidationError(
      "根目录必须包含 index.html（如打包了文件夹，请确保里面有 index.html）"
    );
  }

  let totalBytes = 0;
  const externalHostSet = new Set<string>();
  let detectedParentId: number | null = null;
  const decoder = new TextDecoder("utf-8", { fatal: false });

  for (const [relPath, data] of rawFiles.entries()) {
    totalBytes += data.byteLength;
    if (totalBytes > MAX_UPLOAD_BYTES) {
      throw new UploadValidationError("解压后总大小超过 50 MB 上限");
    }

    const ext = path.extname(relPath).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      throw new UploadValidationError(
        `包含不支持的文件类型：${relPath}（仅支持网页游戏静态资源文件）`
      );
    }

    if (TEXT_SCAN_EXTENSIONS.has(ext) && data.byteLength <= 2 * 1024 * 1024) {
      const text = decoder.decode(data);

      // Block suspected API keys to protect authors from leaking secrets
      for (const pattern of API_KEY_PATTERNS) {
        if (pattern.regex.test(text)) {
          throw new UploadValidationError(
            `在 ${relPath} 中检测到疑似 ${pattern.label}。为防止泄露你的密钥，上传已被拦截，请删除密钥后再试。`
          );
        }
      }

      // Extract external hosts
      const urlRegex = /https?:\/\/([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
      let match: RegExpExecArray | null;
      while ((match = urlRegex.exec(text)) !== null) {
        const host = match[1].toLowerCase();
        if (
          host !== "www.w3.org" &&
          host !== "gamecoop.org" &&
          host !== "gcoopbox.com"
        ) {
          externalHostSet.add(host);
        }
      }

      // Auto-detect parent ID from attribution comment
      if (relPath === "index.html" && detectedParentId === null) {
        const parentMatch = /(?:opengame|gamecoop):parent=(\d+)/i.exec(text);
        if (parentMatch) {
          const parsed = Number(parentMatch[1]);
          if (Number.isInteger(parsed) && parsed > 0) {
            detectedParentId = parsed;
          }
        }
      }
    }
  }

  return {
    files: rawFiles,
    totalBytes,
    fileCount: rawFiles.size,
    externalHosts: Array.from(externalHostSet).slice(0, 50),
    detectedParentId,
  };
}

function getStorageRoot(): string {
  const configured = process.env.GAMES_STORAGE_DIR;
  if (configured && path.isAbsolute(configured)) {
    return configured;
  }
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

export function writeScannedPackageToDisk(
  gameId: number,
  versionLabel: string,
  pkg: ScannedPackage
): void {
  const root = getStorageRoot();
  const targetDir = path.resolve(root, String(gameId), versionLabel);
  if (!targetDir.startsWith(root + path.sep)) {
    throw new Error("Unsafe storage path");
  }

  fs.mkdirSync(targetDir, { recursive: true });
  for (const [relPath, data] of pkg.files.entries()) {
    const fullPath = path.resolve(targetDir, relPath);
    if (!fullPath.startsWith(targetDir + path.sep)) {
      throw new Error("Path traversal blocked");
    }
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    fs.writeFileSync(fullPath, data);
  }
}
