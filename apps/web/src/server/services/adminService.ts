import {
  db,
  devices,
  events,
  games,
  gameVersions,
  ratings,
  users,
} from "@opengame/db";
import { AppError, type GameStatus } from "@opengame/shared";
import { desc, eq, sql } from "drizzle-orm";

export async function getAdminDashboardData() {
  const rows = await db
    .select({
      id: games.id,
      title: games.title,
      status: games.status,
      isFeatured: games.isFeatured,
      licenseCode: games.licenseCode,
      parentId: games.parentId,
      authorNickname: users.nickname,
      sizeBytes: gameVersions.sizeBytes,
      externalHosts: gameVersions.externalHosts,
      createdAt: games.createdAt,
    })
    .from(games)
    .innerJoin(users, eq(games.authorId, users.id))
    .leftJoin(gameVersions, eq(games.currentVersionId, gameVersions.id))
    .orderBy(desc(games.createdAt))
    .limit(100);

  const [[devCnt], [ratCnt], [srcCnt], [contCnt]] = await Promise.all([
    db.select({ c: sql<number>`count(*)::int` }).from(devices),
    db.select({ c: sql<number>`count(*)::int` }).from(ratings),
    db
      .select({ c: sql<number>`count(*)::int` })
      .from(events)
      .where(eq(events.name, "view_source")),
    db
      .select({ c: sql<number>`count(*)::int` })
      .from(events)
      .where(eq(events.name, "continue_click")),
  ]);

  return {
    rows,
    stats: {
      totalGames: rows.length,
      pendingReview: rows.filter((r) => r.status === "review").length,
      totalDevices: devCnt?.c ?? 0,
      totalRatings: ratCnt?.c ?? 0,
      sourceViews: srcCnt?.c ?? 0,
      continueClicks: contCnt?.c ?? 0,
    },
  };
}

export async function updateGameModeration(params: {
  gameId: number;
  reviewerId: number;
  status?: GameStatus;
  isFeatured?: boolean;
}) {
  return db.transaction(async (tx) => {
    const updates: { status?: GameStatus; isFeatured?: boolean } = {};
    if (params.status !== undefined) updates.status = params.status;
    if (params.isFeatured !== undefined) updates.isFeatured = params.isFeatured;

    const [updated] = await tx
      .update(games)
      .set(updates)
      .where(eq(games.id, params.gameId))
      .returning();

    if (!updated) {
      throw AppError.notFound("找不到该作品");
    }

    if (params.status === "live" && updated.currentVersionId) {
      await tx
        .update(gameVersions)
        .set({ reviewedBy: params.reviewerId, liveAt: new Date() })
        .where(eq(gameVersions.id, updated.currentVersionId));
    }

    return updated;
  });
}
