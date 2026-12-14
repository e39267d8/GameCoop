import path from "node:path";
import { ALLOWED_COVER_EXTENSIONS, AppError, MAX_COVER_BYTES } from "@opengame/shared";

export interface ValidatedCover {
  ext: string;
  filename: string;
  buffer: Uint8Array;
}

export function validateCoverImage(
  filename: string,
  buffer: Uint8Array
): ValidatedCover {
  if (buffer.byteLength === 0) {
    throw AppError.validation("封面图片文件为空");
  }
  if (buffer.byteLength > MAX_COVER_BYTES) {
    throw AppError.validation("封面图片不能超过 5 MB");
  }
  const ext = path.extname(filename).toLowerCase();
  if (!ALLOWED_COVER_EXTENSIONS.has(ext)) {
    throw AppError.validation(
      "封面仅支持 PNG、JPG、JPEG、WebP 或 GIF 格式图片"
    );
  }
  return {
    ext,
    filename: `cover${ext}`,
    buffer,
  };
}
