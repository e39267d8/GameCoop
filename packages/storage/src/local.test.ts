import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { LocalDiskStorage } from "./local";

test("LocalDiskStorage put, list, read, delete and path traversal defense", async () => {
  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), "gc-storage-test-"));
  const storage = new LocalDiskStorage(tmpRoot);

  try {
    const files = new Map<string, Uint8Array>([
      ["index.html", new TextEncoder().encode("<h1>Hello</h1>")],
      ["js/app.js", new TextEncoder().encode("console.log(1);")],
    ]);

    await storage.putFiles("42/v1", files);

    const listed = await storage.listFiles("42/v1");
    assert.equal(listed.length, 2);
    assert.equal(listed[0].relPath, "index.html");
    assert.equal(listed[1].relPath, "js/app.js");

    const text = await storage.readTextFile("42/v1", "index.html");
    assert.equal(text?.content, "<h1>Hello</h1>");
    assert.equal(text?.isBinary, false);

    // Path traversal must be rejected / return null
    const escaped = await storage.readFile("42/v1", "../secret.txt");
    assert.equal(escaped, null);

    await assert.rejects(() =>
      storage.putFiles("../evil", new Map([["a.txt", new Uint8Array([1])]]))
    );

    await storage.deletePrefix("42/v1");
    const afterDelete = await storage.listFiles("42/v1");
    assert.equal(afterDelete.length, 0);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});
