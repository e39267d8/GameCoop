import dotenv from "dotenv";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "../../..");
dotenv.config({ path: path.join(REPO_ROOT, ".env") });

const PORT = Number(process.env.RUNNER_PORT || 3001);
const STORAGE_ROOT = process.env.GAMES_STORAGE_DIR
  ? path.resolve(REPO_ROOT, process.env.GAMES_STORAGE_DIR)
  : path.join(REPO_ROOT, "storage/games");
const PARENT_ORIGIN =
  process.env.RUNNER_ALLOWED_PARENT_ORIGIN || "http://localhost:3000";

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

const server = http.createServer((req, res) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");

  const rawUrl = req.url || "/";
  const parsed = new URL(rawUrl, "http://localhost");
  const pathname = decodeURIComponent(parsed.pathname);

  // Health check
  if (pathname === "/__og_health") {
    res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    res.end(JSON.stringify({ ok: true, storageRoot: STORAGE_ROOT }));
    return;
  }

  // Serve injected shim
  if (pathname === "/__og_shim.js") {
    res.writeHead(200, {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "no-cache",
    });
    res.end(SHIM_CONTENT);
    return;
  }

  // Extract game ID from subdomain: g123.opengameplay.xxx or g123.localhost:3001
  const gameId = parseGameIdFromHost(req.headers.host);
  if (!gameId) {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Invalid game subdomain. Expected g<id>.<play-domain>");
    return;
  }

  // Path must be /<version>/...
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

  const versionRoot = path.resolve(STORAGE_ROOT, gameId, version);
  // Prevent escaping STORAGE_ROOT
  if (!versionRoot.startsWith(STORAGE_ROOT + path.sep)) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  const relFile = segments.slice(1).join("/") || "index.html";
  let targetFile = path.resolve(versionRoot, relFile);

  if (
    targetFile !== versionRoot &&
    !targetFile.startsWith(versionRoot + path.sep)
  ) {
    res.writeHead(403, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Forbidden");
    return;
  }

  if (fs.existsSync(targetFile) && fs.statSync(targetFile).isDirectory()) {
    targetFile = path.join(targetFile, "index.html");
  }

  if (!fs.existsSync(targetFile) || !fs.statSync(targetFile).isFile()) {
    send404(res);
    return;
  }

  const ext = path.extname(targetFile).toLowerCase();
  const contentType = MIME_TYPES[ext] || "application/octet-stream";

  if (ext === ".html" || ext === ".htm") {
    const html = fs.readFileSync(targetFile, "utf-8");
    const injected = injectShim(html, gameId, version);
    res.writeHead(200, {
      "Content-Type": contentType,
      "Cache-Control": "no-store",
    });
    res.end(injected);
    return;
  }

  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=3600",
  });
  fs.createReadStream(targetFile).pipe(res);
});

server.listen(PORT, () => {
  console.log(
    `[OpenGame Runner] Listening on http://g1.localhost:${PORT} (storage: ${STORAGE_ROOT})`
  );
});
