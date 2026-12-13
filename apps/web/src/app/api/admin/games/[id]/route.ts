import { NextRequest, NextResponse } from "next/server";
import { db, games, gameVersions } from "@opengame/db";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user || (user.role !== "admin" && user.role !== "reviewer")) {
    return NextResponse.json({ error: "无审核权限" }, { status: 403 });
  }

  const { id } = await params;
  const gameId = Number(id);
  if (!Number.isInteger(gameId) || gameId <= 0) {
    return NextResponse.json({ error: "Invalid game ID" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const updates: {
      status?: "review" | "live" | "hidden" | "folded";
      isFeatured?: boolean;
    } = {};

    if (
      body.status === "live" ||
      body.status === "hidden" ||
      body.status === "review" ||
      body.status === "folded"
    ) {
      updates.status = body.status;
    }
    if (typeof body.isFeatured === "boolean") {
      updates.isFeatured = body.isFeatured;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No valid fields" }, { status: 400 });
    }

    const [updated] = await db
      .update(games)
      .set(updates)
      .where(eq(games.id, gameId))
      .returning();

    if (!updated) {
      return NextResponse.json({ error: "Game not found" }, { status: 404 });
    }

    if (updates.status === "live" && updated.currentVersionId) {
      await db
        .update(gameVersions)
        .set({ reviewedBy: user.id, liveAt: new Date() })
        .where(eq(gameVersions.id, updated.currentVersionId));
    }

    return NextResponse.json({ ok: true, game: updated });
  } catch {
    return NextResponse.json({ error: "更新失败" }, { status: 500 });
  }
}
