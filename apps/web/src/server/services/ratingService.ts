import crypto from "node:crypto";
import {
  db,
  devices,
  games,
  gameVersions,
  playSessions,
  ratings,
  ratingTags,
  tags,
} from "@opengame/db";
import { AppError, RATING_MIN_ACTIVE_SECONDS } from "@opengame/shared";
import { and, asc, eq, sql } from "drizzle-orm";

export interface TagItem {
  id: number;
  name: string;
  polarity: "pos" | "neg" | "issue";
}

export interface RatingSummary {
  totalRatings: number;
  recommendCount: number;
  recommendRate: number | null;
  topTags: Array<{
    id: number;
    name: string;
    polarity: "pos" | "neg" | "issue";
    count: number;
  }>;
}

function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

export async function recordHeartbeat(params: {
  deviceId: string;
  sessionId: string;
  versionId: number;
  deltaSeconds: number;
  restartsDelta: number;
  deviceClass: "mobile" | "desktop";
  fromParam?: string | null;
  rawIp: string;
  userAgent: string;
}) {
  const salt = process.env.IP_HASH_SALT || "dev-salt";
  const ipHash = sha256(`${salt}:${params.rawIp}`);
  const uaHash = sha256(params.userAgent);

  await db
    .insert(devices)
    .values({
      id: params.deviceId,
      deviceClass: params.deviceClass,
      ipHash,
      uaHash,
    })
    .onConflictDoNothing({ target: devices.id });

  await db
    .insert(playSessions)
    .values({
      id: params.sessionId,
      deviceId: params.deviceId,
      versionId: params.versionId,
      activeSeconds: params.deltaSeconds,
      restarts: params.restartsDelta,
      fromParam: params.fromParam ?? null,
      lastHeartbeatAt: new Date(),
    })
    .onConflictDoUpdate({
      target: playSessions.id,
      set: {
        activeSeconds: sql`${playSessions.activeSeconds} + ${params.deltaSeconds}`,
        restarts: sql`${playSessions.restarts} + ${params.restartsDelta}`,
        lastHeartbeatAt: new Date(),
      },
    });

  const [session] = await db
    .select({ activeSeconds: playSessions.activeSeconds })
    .from(playSessions)
    .where(eq(playSessions.id, params.sessionId))
    .limit(1);

  const total = session?.activeSeconds ?? params.deltaSeconds;
  return {
    activeSeconds: total,
    canRate: total >= RATING_MIN_ACTIVE_SECONDS,
  };
}

export async function listActiveTags(): Promise<TagItem[]> {
  if (
    process.env.PREVIEW_DEMO_MODE === "true" &&
    process.env.NODE_ENV !== "production"
  ) {
    return [
      { id: 1, name: "真能玩停不下来", polarity: "pos" },
      { id: 2, name: "离谱但解压", polarity: "pos" },
      { id: 3, name: "有点东西", polarity: "pos" },
      { id: 4, name: "适合接着做", polarity: "pos" },
      { id: 5, name: "只能看不能玩", polarity: "neg" },
      { id: 6, name: "玩两下就腻", polarity: "neg" },
      { id: 7, name: "操作反人类", polarity: "neg" },
      { id: 8, name: "物理引擎发癫", polarity: "neg" },
    ];
  }
  return db
    .select({
      id: tags.id,
      name: tags.name,
      polarity: tags.polarity,
    })
    .from(tags)
    .where(eq(tags.active, true))
    .orderBy(asc(tags.sort), asc(tags.id));
}

export async function getVersionRatingSummary(
  versionId: number
): Promise<RatingSummary> {
  if (
    process.env.PREVIEW_DEMO_MODE === "true" &&
    process.env.NODE_ENV !== "production"
  ) {
    return {
      totalRatings: 0,
      recommendCount: 0,
      recommendRate: null,
      topTags: [],
    };
  }
  const [counts] = await db
    .select({
      total: sql<number>`count(*)::int`,
      recommended: sql<number>`count(*) filter (where ${ratings.recommend} = true)::int`,
    })
    .from(ratings)
    .where(eq(ratings.versionId, versionId));

  const tagRows = await db
    .select({
      id: tags.id,
      name: tags.name,
      polarity: tags.polarity,
      count: sql<number>`count(*)::int`,
    })
    .from(ratingTags)
    .innerJoin(ratings, eq(ratingTags.ratingId, ratings.id))
    .innerJoin(tags, eq(ratingTags.tagId, tags.id))
    .where(eq(ratings.versionId, versionId))
    .groupBy(tags.id, tags.name, tags.polarity)
    .orderBy(sql`count(*) desc`)
    .limit(6);

  const total = counts?.total ?? 0;
  const recommended = counts?.recommended ?? 0;
  return {
    totalRatings: total,
    recommendCount: recommended,
    recommendRate: total > 0 ? Math.round((recommended / total) * 100) : null,
    topTags: tagRows,
  };
}

export async function submitRating(params: {
  deviceId: string;
  versionId: number;
  recommend: boolean;
  tagIds: number[];
}) {
  const uniqueTags = Array.from(new Set(params.tagIds)).slice(0, 3);

  return db.transaction(async (tx) => {
    // Check distribution mode of the version's game
    const [verRow] = await tx
      .select({
        distributionMode: games.distributionMode,
      })
      .from(gameVersions)
      .innerJoin(games, eq(gameVersions.gameId, games.id))
      .where(eq(gameVersions.id, params.versionId))
      .limit(1);

    if (!verRow) {
      throw AppError.notFound("找不到该作品版本");
    }

    // Ensure device exists (downloadable works may rate without iframe heartbeat)
    await tx
      .insert(devices)
      .values({
        id: params.deviceId,
        deviceClass: "desktop",
        ipHash: "",
        uaHash: "",
      })
      .onConflictDoNothing({ target: devices.id });

    if (verRow.distributionMode === "web_hosted") {
      const [playRow] = await tx
        .select({
          totalActive: sql<number>`coalesce(sum(${playSessions.activeSeconds}), 0)::int`,
        })
        .from(playSessions)
        .where(
          and(
            eq(playSessions.deviceId, params.deviceId),
            eq(playSessions.versionId, params.versionId)
          )
        );

      const serverActive = playRow?.totalActive ?? 0;
      if (serverActive < RATING_MIN_ACTIVE_SECONDS) {
        throw AppError.forbidden(
          `有效游玩满 ${RATING_MIN_ACTIVE_SECONDS} 秒后才可以评价（当前记录 ${serverActive} 秒）`,
          { activeSeconds: serverActive }
        );
      }
    }

    const [savedRating] = await tx
      .insert(ratings)
      .values({
        deviceId: params.deviceId,
        versionId: params.versionId,
        recommend: params.recommend,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [ratings.deviceId, ratings.versionId],
        set: {
          recommend: params.recommend,
          updatedAt: new Date(),
        },
      })
      .returning();

    await tx
      .delete(ratingTags)
      .where(eq(ratingTags.ratingId, savedRating.id));

    if (uniqueTags.length > 0) {
      await tx.insert(ratingTags).values(
        uniqueTags.map((tagId) => ({
          ratingId: savedRating.id,
          tagId,
        }))
      );
    }

    return { ratingId: savedRating.id };
  });
}
