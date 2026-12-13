import { db, games, gameVersions, users } from "@opengame/db";
import { desc, eq } from "drizzle-orm";

export interface GameSummary {
  id: number;
  slug: string;
  title: string;
  description: string;
  authorId: number;
  authorNickname: string;
  licenseCode: string;
  licenseAssets: string;
  mobileState: "native" | "overlay" | "pc_only";
  inputs: string[];
  currentVersionId: number;
  versionLabel: string;
  isFeatured: boolean;
  parentId: number | null;
}

const FALLBACK_SAMPLE_GAME: GameSummary = {
  id: 1,
  slug: "bounce-ball",
  title: "弹弹球",
  description:
    "一款单文件开源弹球打砖块小游戏。支持键盘、鼠标和触屏操作，代码清晰，非常适合点“接着做”换皮肤或加关卡。",
  authorId: 1,
  authorNickname: "GameCoop 社区",
  licenseCode: "MIT",
  licenseAssets: "CC BY 4.0",
  mobileState: "native",
  inputs: ["keyboard", "mouse", "touch"],
  currentVersionId: 1,
  versionLabel: "v1",
  isFeatured: true,
  parentId: null,
};

export async function listLiveGames(): Promise<{
  items: GameSummary[];
  usingFallback: boolean;
}> {
  try {
    const rows = await db
      .select({
        id: games.id,
        slug: games.slug,
        title: games.title,
        description: games.description,
        authorId: games.authorId,
        authorNickname: users.nickname,
        licenseCode: games.licenseCode,
        licenseAssets: games.licenseAssets,
        mobileState: games.mobileState,
        inputs: games.inputs,
        currentVersionId: games.currentVersionId,
        versionLabel: gameVersions.versionLabel,
        isFeatured: games.isFeatured,
        parentId: games.parentId,
      })
      .from(games)
      .innerJoin(users, eq(games.authorId, users.id))
      .innerJoin(gameVersions, eq(games.currentVersionId, gameVersions.id))
      .where(eq(games.status, "live"))
      .orderBy(desc(games.isFeatured), desc(games.createdAt));

    return {
      items: rows.map((r) => ({
        ...r,
        currentVersionId: r.currentVersionId ?? 1,
      })),
      usingFallback: false,
    };
  } catch {
    return { items: [FALLBACK_SAMPLE_GAME], usingFallback: true };
  }
}

export async function getGameById(id: number): Promise<{
  game: GameSummary | null;
  usingFallback: boolean;
}> {
  try {
    const rows = await db
      .select({
        id: games.id,
        slug: games.slug,
        title: games.title,
        description: games.description,
        authorId: games.authorId,
        authorNickname: users.nickname,
        licenseCode: games.licenseCode,
        licenseAssets: games.licenseAssets,
        mobileState: games.mobileState,
        inputs: games.inputs,
        currentVersionId: games.currentVersionId,
        versionLabel: gameVersions.versionLabel,
        isFeatured: games.isFeatured,
        parentId: games.parentId,
      })
      .from(games)
      .innerJoin(users, eq(games.authorId, users.id))
      .innerJoin(gameVersions, eq(games.currentVersionId, gameVersions.id))
      .where(eq(games.id, id))
      .limit(1);

    if (rows.length === 0) {
      return { game: null, usingFallback: false };
    }
    const r = rows[0];
    return {
      game: {
        ...r,
        currentVersionId: r.currentVersionId ?? 1,
      },
      usingFallback: false,
    };
  } catch {
    if (id === 1) {
      return { game: FALLBACK_SAMPLE_GAME, usingFallback: true };
    }
    return { game: null, usingFallback: true };
  }
}
