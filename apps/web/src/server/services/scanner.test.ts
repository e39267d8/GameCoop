import test from "node:test";
import assert from "node:assert/strict";
import { zipSync } from "fflate";
import { AppError } from "@opengame/shared";
import { scanUploadedPackage } from "./scanner";

const enc = (s: string) => new TextEncoder().encode(s);

test("scans single HTML and auto-detects parent ID and external hosts", () => {
  const html = `<!-- gamecoop:parent=12 基于《弹弹球》by 测试，MIT -->
  <html><script src="https://esm.sh/three"></script><body>ok</body></html>`;
  const pkg = scanUploadedPackage("game.html", enc(html));

  assert.equal(pkg.fileCount, 1);
  assert.equal(pkg.detectedParentId, 12);
  assert.deepEqual(pkg.externalHosts, ["esm.sh"]);
});

test("unwraps single top-level folder inside ZIP", () => {
  const zipped = zipSync({
    "my-game/index.html": enc("<html><body>hi</body></html>"),
    "my-game/main.js": enc("console.log('hi')"),
  });
  const pkg = scanUploadedPackage("my-game.zip", zipped);
  assert.equal(pkg.fileCount, 2);
  assert.equal(pkg.files.has("index.html"), true);
  assert.equal(pkg.files.has("main.js"), true);
});

test("blocks suspected API keys in uploaded files", () => {
  const html = `<html><script>const k = "sk-1234567890abcdefghijklmnop";</script></html>`;
  assert.throws(
    () => scanUploadedPackage("leak.html", enc(html)),
    (err) => err instanceof AppError && err.code === "VALIDATION_ERROR"
  );
});

test("blocks disallowed executable file extensions in ZIP", () => {
  const zipped = zipSync({
    "index.html": enc("<html></html>"),
    "malware.exe": enc("MZ"),
  });
  assert.throws(
    () => scanUploadedPackage("bad.zip", zipped),
    (err) => err instanceof AppError && err.code === "VALIDATION_ERROR"
  );
});
