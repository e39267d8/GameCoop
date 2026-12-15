import { NextRequest, NextResponse } from "next/server";
import { AppError } from "@opengame/shared";
import { handleApiError } from "@/server/http";
import {
  buildGameDownload,
  getGameById,
  incrementGameDownload,
} from "@/server/services/gameService";
import { recordEvent } from "@/server/services/eventService";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const gameId = Number(id);
    if (!Number.isInteger(gameId) || gameId <= 0) {
      throw AppError.validation("无效的作品编号");
    }

    const game = await getGameById(gameId);
    if (!game) {
      throw AppError.notFound("作品不存在");
    }

    const forceZip = req.nextUrl.searchParams.get("format") === "zip";
    const pkg = await buildGameDownload(
      game.id,
      game.versionLabel,
      game.slug,
      forceZip
    );
    if (!pkg) {
      throw AppError.notFound("作品源码文件不存在");
    }

    const deviceId = req.cookies.get("og_device_id")?.value ?? null;
    await incrementGameDownload(game.id);
    void recordEvent({
      name: "download",
      deviceId,
      payload: { gameId: game.id, version: game.versionLabel, forceZip },
    });

    return new NextResponse(Buffer.from(pkg.buffer), {
      status: 200,
      headers: {
        "Content-Type": pkg.contentType,
        "Content-Disposition": `attachment; filename="${pkg.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    return handleApiError(err, "GET /api/games/[id]/download");
  }
}
