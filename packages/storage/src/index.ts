import fs from "node:fs";
import path from "node:path";
import { LocalDiskStorage } from "./local";
import type { StorageProvider } from "./types";

export * from "./types";
export * from "./local";

export function resolveDefaultStorageRoot(configured?: string): string {
  if (configured && path.isAbsolute(configured)) {
    return configured;
  }
  const candidates = [
    configured ? path.resolve(process.cwd(), configured) : "",
    configured ? path.resolve(process.cwd(), "../..", configured) : "",
    path.resolve(process.cwd(), "storage/games"),
    path.resolve(process.cwd(), "../../storage/games"),
  ].filter(Boolean);

  for (const dir of candidates) {
    if (fs.existsSync(dir)) return dir;
  }
  return path.resolve(process.cwd(), "../../storage/games");
}

let cachedProvider: StorageProvider | null = null;

export function getStorageProvider(): StorageProvider {
  if (cachedProvider) return cachedProvider;

  const driver = (process.env.STORAGE_DRIVER || "local").toLowerCase();
  if (driver === "local") {
    const root = resolveDefaultStorageRoot(process.env.GAMES_STORAGE_DIR);
    cachedProvider = new LocalDiskStorage(root);
    return cachedProvider;
  }

  throw new Error(
    `Unsupported STORAGE_DRIVER="${driver}". Supported drivers: local`
  );
}
