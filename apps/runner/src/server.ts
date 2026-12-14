import dotenv from "dotenv";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { LocalDiskStorage, getStorageProvider } from "@opengame/storage";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../..");
dotenv.config({ path: path.join(REPO_ROOT, ".env") });

const PORT = Number(process.env.RUNNER_PORT || 3001);
const PARENT_ORIGIN =
  process.env.RUNNER_ALLOWED_PARENT_ORIGIN || "http://localhost:3000";

const storage = process.env.GAMES_STORAGE_DIR
  ? new LocalDiskStorage(path.resolve(REPO_ROOT, process.env.GAMES_STORAGE_DIR))
  : getStorageProvider();

const SHIM_PATH = fs.existsSync(path.resolve(__dirname, "shim.js"))
  ? path.resolve(__dirname, "shim.js")
  : path.resolve(__dirname, "../src/shim.js");
const SHIM_CONTENT = fs.readFileSync(SHIM_PATH, "utf-8");

const MIME_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".htm": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".mjs": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".wasm": "application/wasm",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".ttf": "font/ttf",
  ".txt": "text/plain; charset=utf-8",
  ".glb": "model/gltf-binary",
  ".gltf": "model/gltf+json",
};

function parseGameIdFromHost(hostHeader: string | undefined): string | null {
  if (!hostHeader) return null;
  const hostname = hostHeader.split(":")[0].toLowerCase();
  const match = /^g(\d+)\./.exec(hostname);
  return match ? match[1] : null;
}

function injectShim(html: string, gameId: string, version: string): string {
  const tag = `<script src="/__og_shim.js" data-game-id="${gameId}" data-version="${version}" data-parent-origin="${PARENT_ORIGIN}"></script>`;
  if (/<\/head>/i.test(html)) {
    return html.replace(/<\/head>/i, `${tag}\n</head>`);
  }
  if (/<body[^>]*>/i.test(html)) {
    return html.replace(/<body[^>]*>/i, (m) => `${m}\n${tag}`);
  }
  return `${tag}\n${html}`;
}

function send404(res: http.ServerResponse, msg = "Not Found") {
  res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
  res.end(msg);
}

const server = http.createServer(async (req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");

  const rawUrl = req.url || "/";
  const parsed = new URL(rawUrl, "http://localhost");
  const pathname = decodeURIComponent(parsed.pathname);

  if (pathname === "/__og_health") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true, driver: storage.driver }));
    return;
  }

  if (pathname === "/__og_shim.js") {
    res.writeHead(200, {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
    });
    res.end(SHIM_CONTENT);
    return;
  }

  const gameId = parseGameIdFromHost(req.headers.host);
  if (!gameId) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Invalid game subdomain. Expected g<id>.<play-domain>");
    return;
  }

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    send404(res, "Version missing in path (expected /v1/)");
    return;
  }

  const version = segments[0];
  if (!/^[a-zA-Z0-9._-]+$/.test(version)) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Invalid version label");
    return;
  }

  const prefix = `${gameId}/${version}`;
  const relFile = segments.slice(1).join("/") || "index.html";
  const ext = path.extname(relFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  if (ext === ".html" || ext === ".htm") {
    const buf = await storage.readFile(prefix, relFile);
    if (!buf) {
      send404(res);
      return;
    }
    const html = new TextDecoder("utf-8").decode(buf);
    const injected = injectShim(html, gameId, version);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
    });
    res.end(injected);
    return;
  }

  // Fast-path local streaming if supported, otherwise buffer from StorageProvider
  const localPath = storage.resolveLocalFilePath?.(prefix, relFile);
  if (localPath) {
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=3600",
    });
    fs.createReadStream(localPath).pipe(res);
    return;
  }

  const fileBuf = await storage.readFile(prefix, relFile);
  if (!fileBuf) {
    send404(res);
    return;
  }
  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=3600",
  });
  res.end(Buffer.from(fileBuf));
});

server.listen(PORT, () => {
  console.log(
    `[GameCoop Runner] Listening on port ${PORT} (storage driver: ${storage.driver})`
  );
});
