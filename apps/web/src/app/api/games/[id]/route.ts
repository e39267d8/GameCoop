import { NextRequest, NextResponse } from "next/server";
import { AppError, updateGameSchema } from "@opengame/shared";
import { handleApiError } from "@/server/http";
import { getCurrentUser } from "@/server/services/authService";
import { updateGameDetails } from "@/server/services/gameEditService";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      throw AppError.unauthorized("请先登录后再编辑");
    }

    const { id } = await params;
    const gameId = Number(id);
    if (!Number.isInteger(gameId) || gameId <= 0) {
      throw AppError.validation("无效的作品编号");
    }

    const form = await req.formData();

    const platformsRaw = String(form.get("platforms") || "").trim();
    const platforms = platformsRaw
      ? platformsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const meta = updateGameSchema.parse({
      title: String(form.get("title") || ""),
      description: String(form.get("description") || ""),
      runInstructions: String(form.get("runInstructions") || ""),
      repoUrl: String(form.get("repoUrl") || ""),
      aiTools: String(form.get("aiTools") || ""),
      platforms,
      mobileState: String(form.get("mobileState") || "pc_only"),
      changeSummary: String(form.get("changeSummary") || ""),
    });

    const coverEntry = form.get("cover");
    const coverFile =
      coverEntry instanceof File && coverEntry.size > 0
        ? {
            filename: coverEntry.name,
            buffer: new Uint8Array(await coverEntry.arrayBuffer()),
          }
        : null;

    await updateGameDetails({
      user,
      gameId,
      title: meta.title,
      description: meta.description,
      runInstructions: meta.runInstructions,
      repoUrl: meta.repoUrl,
      aiToolsRaw: meta.aiTools,
      platforms: meta.platforms,
      mobileState: meta.mobileState,
      changeSummary: meta.changeSummary,
      coverFile,
      removeCover: form.get("removeCover") === "true",
    });

    return NextResponse.json({ ok: true, gameId });
  } catch (err) {
    return handleApiError(err, "PATCH /api/games/[id]");
  }
}
