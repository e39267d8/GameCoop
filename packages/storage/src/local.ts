import fs from "node:fs";
import path from "node:path";
import {
  MAX_VIEWABLE_FILE_BYTES,
  TEXT_FILE_EXTENSIONS,
} from "@opengame/shared";
import type {
  StorageProvider,
  StoredFileEntry,
  TextFileResult,
} from "./types";

function assertSafeSegment(segment: string): void {
  if (
    !segment ||
    segment === "." ||
    segment === ".." ||
    segment.includes("\\") ||
    segment.includes("\0")
  ) {
    throw new Error(`Unsafe path segment: ${segment}`);
  }
}

export class LocalDiskStorage implements StorageProvider {
  public readonly driver = "local";
  public readonly rootDir: string;

  constructor(rootDir: string) {
    this.rootDir = path.resolve(rootDir);
  }

  private resolvePrefixDir(prefix: string): string {
    const cleanSegments = prefix
      .replace(/\\/g, "/")
      .split("/")
      .filter(Boolean);
    if (cleanSegments.length === 0) {
      throw new Error("Storage prefix cannot be empty");
    }
    for (const seg of cleanSegments) {
      assertSafeSegment(seg);
    }
    const target = path.resolve(this.rootDir, ...cleanSegments);
    if (!target.startsWith(this.rootDir + path.sep)) {
      throw new Error("Path traversal blocked");
    }
    return target;
  }

  private resolveFileInPrefix(prefix: string, relPath: string): string {
    const baseDir = this.resolvePrefixDir(prefix);
    const cleanRel = relPath.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!cleanRel) {
      throw new Error("Relative path cannot be empty");
    }
    for (const seg of cleanRel.split("/")) {
      assertSafeSegment(seg);
    }
    const fullPath = path.resolve(baseDir, cleanRel);
    if (!fullPath.startsWith(baseDir + path.sep)) {
      throw new Error("Path traversal blocked");
    }
    return fullPath;
  }

  async putFiles(prefix: string, files: Map<string, Uint8Array>): Promise<void> {
    const baseDir = this.resolvePrefixDir(prefix);
    fs.mkdirSync(baseDir, { recursive: true });
    for (const [relPath, data] of files.entries()) {
      const fullPath = this.resolveFileInPrefix(prefix, relPath);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      fs.writeFileSync(fullPath, data);
    }
  }

  async listFiles(prefix: string): Promise<StoredFileEntry[]> {
    let baseDir: string;
    try {
      baseDir = this.resolvePrefixDir(prefix);
    } catch {
      return [];
    }
    if (!fs.existsSync(baseDir)) return [];

    const results: StoredFileEntry[] = [];

    function walk(currentDir: string, relPrefix: string) {
      const entries = fs.readdirSync(currentDir, { withFileTypes: true });
      for (const entry of entries) {
        if (entry.name.startsWith(".")) continue;
        const fullPath = path.join(currentDir, entry.name);
        const relPath = relPrefix ? `${relPrefix}/${entry.name}` : entry.name;
        if (entry.isDirectory()) {
          walk(fullPath, relPath);
        } else if (entry.isFile()) {
          const stat = fs.statSync(fullPath);
          const ext = path.extname(entry.name).toLowerCase();
          results.push({
            relPath,
            sizeBytes: stat.size,
            isText: TEXT_FILE_EXTENSIONS.has(ext),
          });
        }
      }
    }

    walk(baseDir, "");

    results.sort((a, b) => {
      if (a.relPath === "index.html") return -1;
      if (b.relPath === "index.html") return 1;
      return a.relPath.localeCompare(b.relPath);
    });

    return results;
  }

  async readFile(prefix: string, relPath: string): Promise<Uint8Array | null> {
    try {
      const fullPath = this.resolveFileInPrefix(prefix, relPath);
      if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
        return null;
      }
      return new Uint8Array(fs.readFileSync(fullPath));
    } catch {
      return null;
    }
  }

  async readTextFile(
    prefix: string,
    relPath: string,
    maxBytes = MAX_VIEWABLE_FILE_BYTES
  ): Promise<TextFileResult | null> {
    let fullPath: string;
    try {
      fullPath = this.resolveFileInPrefix(prefix, relPath);
    } catch {
      return null;
    }
    if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
      return null;
    }

    const ext = path.extname(fullPath).toLowerCase();
    if (!TEXT_FILE_EXTENSIONS.has(ext)) {
      return { content: "", truncated: false, isBinary: true };
    }

    const stat = fs.statSync(fullPath);
    if (stat.size > maxBytes) {
      const fd = fs.openSync(fullPath, "r");
      const buf = Buffer.alloc(maxBytes);
      fs.readSync(fd, buf, 0, maxBytes, 0);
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

  async deletePrefix(prefix: string): Promise<void> {
    const baseDir = this.resolvePrefixDir(prefix);
    if (fs.existsSync(baseDir)) {
      fs.rmSync(baseDir, { recursive: true, force: true });
    }
  }

  resolveLocalFilePath(prefix: string, relPath: string): string | null {
    try {
      let fullPath = this.resolveFileInPrefix(prefix, relPath);
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isDirectory()) {
        fullPath = path.join(fullPath, "index.html");
      }
      if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
        return null;
      }
      return fullPath;
    } catch {
      return null;
    }
  }
}
