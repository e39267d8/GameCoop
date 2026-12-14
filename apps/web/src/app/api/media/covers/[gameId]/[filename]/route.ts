import { NextRequest, NextResponse } from "next/server";
import path from "node:path";
import { ALLOWED_COVER_EXTENSIONS, AppError } from "@opengame/shared";
import { getStorageProvider } from "@opengame/storage";
import { handleApiError } from "@/server/http";

const COVER_MIME: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".gif": "image/gif",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ gameId: string; filename: string }> }
) {
  try {
    const { gameId, filename } = await params;
    if (!/^\d+$/.test(gameId)) {
      throw AppError.validation("Invalid game ID");
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(filename)) {
      throw AppError.validation("Invalid filename");
    }
    const ext = path.extname(filename).toLowerCase();
    if (!ALLOWED_COVER_EXTENSIONS.has(ext)) {
      throw AppError.notFound("Unsupported media type");
    }

    const storage = getStorageProvider();
    const data = await storage.readFile(`media/covers/${gameId}`, filename);
    if (!data) {
      throw AppError.notFound("Cover image not found");
    }

    return new NextResponse(Buffer.from(data), {
      status: 200,
      headers: {
        "Content-Type": COVER_MIME[ext] || "application/octet-stream",
        "Cache-Control": "public, max-age=86400",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    return handleApiError(err, "GET /api/media/covers");
  }
}
