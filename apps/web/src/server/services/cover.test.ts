import test from "node:test";
import assert from "node:assert/strict";
import { AppError, MAX_COVER_BYTES } from "@opengame/shared";
import { validateCoverImage } from "./cover";

test("accepts valid PNG/WebP cover images", () => {
  const res = validateCoverImage("thumb.webp", new Uint8Array([1, 2, 3]));
  assert.equal(res.filename, "cover.webp");
  assert.equal(res.ext, ".webp");
});

test("rejects unsupported cover extensions like SVG or EXE", () => {
  assert.throws(
    () => validateCoverImage("xss.svg", new Uint8Array([1, 2])),
    (err) => err instanceof AppError && err.code === "VALIDATION_ERROR"
  );
  assert.throws(
    () => validateCoverImage("bad.exe", new Uint8Array([1, 2])),
    (err) => err instanceof AppError && err.code === "VALIDATION_ERROR"
  );
});

test("rejects oversized cover images over 5 MB", () => {
  const huge = new Uint8Array(MAX_COVER_BYTES + 1);
  assert.throws(
    () => validateCoverImage("big.png", huge),
    (err) => err instanceof AppError && err.code === "VALIDATION_ERROR"
  );
});
