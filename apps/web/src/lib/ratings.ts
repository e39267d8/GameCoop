import { db, ratings, ratingTags, tags } from "@opengame/db";
import { asc, eq, sql } from "drizzle-orm";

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

export const FALLBACK_TAGS: TagItem[] = [
  { id: 1, name: "真能玩停不下来", polarity: "pos" },
  { id: 2, name: "离谱但解压", polarity: "pos" },
  { id: 3, name: "有点东西", polarity: "pos" },
  { id: 4, name: "适合接着做", polarity: "pos" },
  { id: 5, name: "只能看不能玩", polarity: "neg" },
  { id: 6, name: "玩两下就腻", polarity: "neg" },
  { id: 7, name: "操作反人类", polarity: "neg" },
  { id: 8, name: "物理引擎发癫", polarity: "neg" },
  { id: 9, name: "白屏或报错", polarity: "issue" },
  { id: 10, name: "手机玩不了", polarity: "issue" },
  { id: 11, name: "内容不适", polarity: "issue" },
  { id: 12, name: "盗用他人作品", polarity: "issue" },
];

export async function listActiveTags(): Promise<TagItem[]> {
  try {
    const rows = await db
      .select({
        id: tags.id,
        name: tags.name,
        polarity: tags.polarity,
      })
      .from(tags)
      .where(eq(tags.active, true))
      .orderBy(asc(tags.sort), asc(tags.id));

    return rows.length > 0 ? rows : FALLBACK_TAGS;
  } catch {
    return FALLBACK_TAGS;
  }
}

export async function getVersionRatingSummary(
  versionId: number
): Promise<RatingSummary> {
  try {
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
  } catch {
    return {
      totalRatings: 0,
      recommendCount: 0,
      recommendRate: null,
      topTags: [],
    };
  }
}
