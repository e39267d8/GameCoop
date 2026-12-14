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

test("downloadable mode accepts Blender/Python ZIP without index.html and detects parent in README", () => {
  const zipped = zipSync({
    "edinburgh/README.md": enc(
      "<!-- gamecoop:parent=7 基于《爱丁堡》by w1379，MIT -->\n# Edinburgh"
    ),
    "edinburgh/build_city.py": enc("import bpy\nprint('hello')"),
    "edinburgh/scene.blend": enc("BLENDER"),
  });
  const pkg = scanUploadedPackage("edinburgh.zip", zipped, "downloadable");
  assert.equal(pkg.fileCount, 3);
  assert.equal(pkg.detectedParentId, 7);
  assert.equal(pkg.files.has("build_city.py"), true);
});

test("downloadable mode still blocks .exe and leaked API keys in Python files", () => {
  const exeZip = zipSync({
    "README.md": enc("# ok"),
    "installer.exe": enc("MZ"),
  });
  assert.throws(
    () => scanUploadedPackage("exe.zip", exeZip, "downloadable"),
    (err) => err instanceof AppError && err.code === "VALIDATION_ERROR"
  );

  const leakZip = zipSync({
    "main.py": enc('API_KEY = "sk-ant-1234567890abcdefghijklmnop"'),
  });
  assert.throws(
    () => scanUploadedPackage("leak.zip", leakZip, "downloadable"),
    (err) => err instanceof AppError && err.code === "VALIDATION_ERROR"
  );
});
