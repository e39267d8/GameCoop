import { NextRequest, NextResponse } from "next/server";
import { AppError, rateGameSchema } from "@opengame/shared";
import { handleApiError } from "@/server/http";
import { submitRating } from "@/server/services/ratingService";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const gameId = Number(id);
    if (!Number.isInteger(gameId) || gameId <= 0) {
      throw AppError.validation("无效的作品编号");
    }

    const body = rateGameSchema.parse(await req.json());
    const result = await submitRating(body);
    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return handleApiError(err, "POST /api/games/[id]/rate");
  }
}
