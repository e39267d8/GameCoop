import { NextRequest, NextResponse } from "next/server";
import { db, playSessions, ratings, ratingTags } from "@opengame/db";
import { and, eq, sql } from "drizzle-orm";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const gameId = Number(id);
  if (!Number.isInteger(gameId) || gameId <= 0) {
    return NextResponse.json({ error: "Invalid game ID" }, { status: 400 });
  }

  try {
    const body = await req.json();
    const deviceId = String(body.deviceId || "");
    const versionId = Number(body.versionId);
    const recommend = Boolean(body.recommend);
    const clientActiveSeconds = Number(body.clientActiveSeconds || 0);
    const rawTagIds: unknown[] = Array.isArray(body.tagIds) ? body.tagIds : [];
    const tagIds = Array.from(
      new Set(
        rawTagIds
          .map((t) => Number(t))
          .filter((n) => Number.isInteger(n) && n > 0)
      )
    ).slice(0, 3);

    if (!UUID_REGEX.test(deviceId) || !Number.isInteger(versionId)) {
      return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
    }

    try {
      // Server-side 30s active playtime verification
      const [playRow] = await db
        .select({
          totalActive: sql<number>`coalesce(sum(${playSessions.activeSeconds}), 0)::int`,
        })
        .from(playSessions)
        .where(
          and(
            eq(playSessions.deviceId, deviceId),
            eq(playSessions.versionId, versionId)
          )
        );

      const serverActive = playRow?.totalActive ?? 0;
      if (serverActive < 30) {
        return NextResponse.json(
          {
            error: `有效游玩满 30 秒后才可以评价（当前服务端记录 ${serverActive} 秒）`,
            activeSeconds: serverActive,
          },
          { status: 403 }
        );
      }

      const [savedRating] = await db
        .insert(ratings)
        .values({
          deviceId,
          versionId,
          recommend,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: [ratings.deviceId, ratings.versionId],
          set: {
            recommend,
            updatedAt: new Date(),
          },
        })
        .returning();

      await db
        .delete(ratingTags)
        .where(eq(ratingTags.ratingId, savedRating.id));

      if (tagIds.length > 0) {
        await db.insert(ratingTags).values(
          tagIds.map((tagId) => ({
            ratingId: savedRating.id,
            tagId,
          }))
        );
      }

      return NextResponse.json({
        ok: true,
        persisted: true,
        ratingId: savedRating.id,
      });
    } catch {
      // Graceful fallback when Postgres is disconnected in local dev
      if (clientActiveSeconds < 30) {
        return NextResponse.json(
          { error: "有效游玩满 30 秒后才可以评价" },
          { status: 403 }
        );
      }
      return NextResponse.json({
        ok: true,
        persisted: false,
      });
    }
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
}
