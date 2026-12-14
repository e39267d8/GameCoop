export interface StoredFileEntry {
  relPath: string; // POSIX relative path, e.g. "index.html" or "assets/bg.png"
  sizeBytes: number;
  isText: boolean;
}

export interface TextFileResult {
  content: string;
  truncated: boolean;
  isBinary: boolean;
}

/**
 * Unified storage abstraction for static project/game packages & assets.
 * Swap LocalDiskStorage for S3/Cloudflare R2 by implementing this interface.
 */
export interface StorageProvider {
  readonly driver: string;
  putFiles(prefix: string, files: Map<string, Uint8Array>): Promise<void>;
  listFiles(prefix: string): Promise<StoredFileEntry[]>;
  readFile(prefix: string, relPath: string): Promise<Uint8Array | null>;
  readTextFile(
    prefix: string,
    relPath: string,
    maxBytes?: number
  ): Promise<TextFileResult | null>;
  deletePrefix(prefix: string): Promise<void>;
  /** Optional local filesystem fast-path for static streaming (local driver only). */
  resolveLocalFilePath?(prefix: string, relPath: string): string | null;
}
