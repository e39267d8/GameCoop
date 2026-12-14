import { NextRequest, NextResponse } from "next/server";
import { adminPatchGameSchema, AppError } from "@opengame/shared";
import { handleApiError } from "@/server/http";
import { getCurrentUser } from "@/server/services/authService";
import { updateGameModeration } from "@/server/services/adminService";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user || (user.role !== "admin" && user.role !== "reviewer")) {
      throw AppError.forbidden("无审核权限");
    }

    const { id } = await params;
    const gameId = Number(id);
    if (!Number.isInteger(gameId) || gameId <= 0) {
      throw AppError.validation("无效的作品编号");
    }

    const body = adminPatchGameSchema.parse(await req.json());
    const updated = await updateGameModeration({
      gameId,
      reviewerId: user.id,
      status: body.status,
      isFeatured: body.isFeatured,
    });

    return NextResponse.json({ ok: true, game: updated });
  } catch (err) {
    return handleApiError(err, "PATCH /api/admin/games/[id]");
  }
}
