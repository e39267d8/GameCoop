import { NextRequest, NextResponse } from "next/server";
import { AppError } from "@opengame/shared";
import { handleApiError } from "@/server/http";
import { getCurrentUser } from "@/server/services/authService";
import { toggleFavorite } from "@/server/services/gameService";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      throw AppError.unauthorized("请先登录后再收藏作品");
    }

    const { id } = await params;
    const gameId = Number(id);
    if (!Number.isInteger(gameId) || gameId <= 0) {
      throw AppError.validation("无效的作品编号");
    }

    const result = await toggleFavorite(user.id, gameId);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return handleApiError(err, "POST /api/games/[id]/favorite");
  }
}
