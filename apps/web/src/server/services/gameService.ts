import { db, games, gameVersions, users } from "@opengame/db";
import { getStorageProvider, type StoredFileEntry } from "@opengame/storage";
import {
  INLINE_PROMPT_LIMIT_BYTES,
  type DistributionMode,
  type MobileState,
} from "@opengame/shared";
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { zipSync } from "fflate";

export interface GameSummary {
  id: number;
  slug: string;
  title: string;
  description: string;
  authorId: number;
  authorNickname: string;
  licenseCode: string;
  licenseAssets: string;
  distributionMode: DistributionMode;
  platforms: string[];
  runInstructions: string;
  repoUrl: string | null;
  cover: string | null;
  mobileState: MobileState;
  inputs: string[];
  currentVersionId: number;
  versionLabel: string;
  sizeBytes: number;
  fileCount: number;
  isFeatured: boolean;
  parentId: number | null;
  changeSummary: string;
  derivativeCount: number;
}

export interface TreeNode {
  id: number;
  title: string;
  authorId: number;
  authorNickname: string;
  parentId: number | null;
  rootId: number | null;
  depth: number;
  licenseCode: string;
  distributionMode: DistributionMode;
  changeSummary: string;
  children: TreeNode[];
}

function isLocalPreviewDemo(): boolean {
  return (
    process.env.PREVIEW_DEMO_MODE === "true" &&
    process.env.NODE_ENV !== "production"
  );
}

const PREVIEW_SAMPLE_GAME: GameSummary = {
  id: 1,
  slug: "bounce-ball",
  title: "弹弹球",
  description:
    "一款单文件开源弹球打砖块小游戏。支持键盘、鼠标和触屏操作，代码清晰，非常适合点“接着做”换皮肤或加关卡。",
  authorId: 1,
  authorNickname: "GameCoop 社区",
  licenseCode: "MIT",
  licenseAssets: "CC BY 4.0",
  distributionMode: "web_hosted",
  platforms: [],
  runInstructions: "",
  repoUrl: null,
  cover: null,
  mobileState: "native",
  inputs: ["keyboard", "mouse", "touch"],
  currentVersionId: 1,
  versionLabel: "v1",
  sizeBytes: 9800,
  fileCount: 1,
  isFeatured: true,
  parentId: null,
  changeSummary: "",
  derivativeCount: 0,
};

export async function listLiveGames(filters?: {
  featuredOnly?: boolean;
  mobileOnly?: boolean;
  mode?: DistributionMode;
  sortBy?: "latest" | "most_derived";
}): Promise<GameSummary[]> {
  if (isLocalPreviewDemo()) {
    return [PREVIEW_SAMPLE_GAME].filter((g) => {
      if (filters?.featuredOnly && !g.isFeatured) return false;
      if (filters?.mode && g.distributionMode !== filters.mode) return false;
      if (filters?.mobileOnly && g.mobileState === "pc_only") return false;
      return true;
    });
  }
  const [rows, derivRows] = await Promise.all([
    db
      .select({
        id: games.id,
        slug: games.slug,
        title: games.title,
        description: games.description,
        authorId: games.authorId,
        authorNickname: users.nickname,
        licenseCode: games.licenseCode,
        licenseAssets: games.licenseAssets,
        distributionMode: games.distributionMode,
        platforms: games.platforms,
        runInstructions: games.runInstructions,
        repoUrl: games.repoUrl,
        cover: games.cover,
        mobileState: games.mobileState,
        inputs: games.inputs,
        currentVersionId: games.currentVersionId,
        versionLabel: gameVersions.versionLabel,
        sizeBytes: gameVersions.sizeBytes,
        fileCount: gameVersions.fileCount,
        isFeatured: games.isFeatured,
        parentId: games.parentId,
        changeSummary: games.changeSummary,
      })
      .from(games)
      .innerJoin(users, eq(games.authorId, users.id))
      .innerJoin(gameVersions, eq(games.currentVersionId, gameVersions.id))
      .where(eq(games.status, "live"))
      .orderBy(desc(games.isFeatured), desc(games.createdAt)),
    db
      .select({
        rootId: games.rootId,
        parentId: games.parentId,
      })
      .from(games)
      .where(eq(games.status, "live")),
  ]);

  // Count total derivatives in each root tree & direct children per parent
  const directCountMap = new Map<number, number>();
  const treeExtraCountMap = new Map<number, number>();
  for (const d of derivRows) {
    if (d.parentId) {
      directCountMap.set(d.parentId, (directCountMap.get(d.parentId) ?? 0) + 1);
      if (d.rootId) {
        treeExtraCountMap.set(
          d.rootId,
          (treeExtraCountMap.get(d.rootId) ?? 0) + 1
        );
      }
    }
  }

  let list = rows
    .map((r) => ({
      ...r,
      currentVersionId: r.currentVersionId ?? 1,
      derivativeCount:
        r.parentId === null
          ? treeExtraCountMap.get(r.id) ?? 0
          : directCountMap.get(r.id) ?? 0,
    }))
    .filter((g) => {
      if (filters?.featuredOnly && !g.isFeatured) return false;
      if (filters?.mode && g.distributionMode !== filters.mode) return false;
      if (
        filters?.mobileOnly &&
        (g.distributionMode !== "web_hosted" || g.mobileState === "pc_only")
      ) {
        return false;
      }
      return true;
    });

  if (filters?.sortBy === "most_derived") {
    list = list
      .filter((g) => g.parentId === null)
      .sort((a, b) => b.derivativeCount - a.derivativeCount);
  }

  return list;
}

export async function getGameById(id: number): Promise<GameSummary | null> {
  if (isLocalPreviewDemo()) {
    return id === 1 ? PREVIEW_SAMPLE_GAME : null;
  }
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
      distributionMode: games.distributionMode,
      platforms: games.platforms,
      runInstructions: games.runInstructions,
      repoUrl: games.repoUrl,
      cover: games.cover,
      mobileState: games.mobileState,
      inputs: games.inputs,
      currentVersionId: games.currentVersionId,
      versionLabel: gameVersions.versionLabel,
      sizeBytes: gameVersions.sizeBytes,
      fileCount: gameVersions.fileCount,
      isFeatured: games.isFeatured,
      parentId: games.parentId,
      changeSummary: games.changeSummary,
    })
    .from(games)
    .innerJoin(users, eq(games.authorId, users.id))
    .innerJoin(gameVersions, eq(games.currentVersionId, gameVersions.id))
    .where(eq(games.id, id))
    .limit(1);

  if (rows.length === 0) return null;
  const r = rows[0];
  return {
    ...r,
    currentVersionId: r.currentVersionId ?? 1,
    derivativeCount: 0,
  };
}

export async function getVersionFiles(
  gameId: number,
  versionLabel: string
): Promise<StoredFileEntry[]> {
  return getStorageProvider().listFiles(`${gameId}/${versionLabel}`);
}

export async function readVersionTextFile(
  gameId: number,
  versionLabel: string,
  relPath: string
) {
  return getStorageProvider().readTextFile(`${gameId}/${versionLabel}`, relPath);
}

export async function getInlineSourceInfo(
  gameId: number,
  versionLabel: string
): Promise<{
  isSingleSmallFile: boolean;
  totalBytes: number;
  fileCount: number;
  inlineCode: string | null;
}> {
  const storage = getStorageProvider();
  const prefix = `${gameId}/${versionLabel}`;
  const files = await storage.listFiles(prefix);
  const totalBytes = files.reduce((sum, f) => sum + f.sizeBytes, 0);

  if (
    files.length === 1 &&
    files[0].isText &&
    totalBytes <= INLINE_PROMPT_LIMIT_BYTES
  ) {
    const read = await storage.readTextFile(prefix, files[0].relPath);
    return {
      isSingleSmallFile: true,
      totalBytes,
      fileCount: 1,
      inlineCode: read?.content ?? null,
    };
  }

  return {
    isSingleSmallFile: false,
    totalBytes,
    fileCount: files.length,
    inlineCode: null,
  };
}

export async function buildGameDownload(
  gameId: number,
  versionLabel: string,
  slug: string,
  forceZip = false
): Promise<{ buffer: Uint8Array; filename: string; contentType: string } | null> {
  const storage = getStorageProvider();
  const prefix = `${gameId}/${versionLabel}`;
  const files = await storage.listFiles(prefix);
  if (files.length === 0) return null;

  if (
    !forceZip &&
    files.length === 1 &&
    files[0].relPath.toLowerCase().endsWith(".html")
  ) {
    const data = await storage.readFile(prefix, files[0].relPath);
    if (!data) return null;
    return {
      buffer: data,
      filename: `${slug}-${versionLabel}.html`,
      contentType: "text/html; charset=utf-8",
    };
  }

  const zipInput: Record<string, Uint8Array> = {};
  for (const file of files) {
    const data = await storage.readFile(prefix, file.relPath);
    if (data) {
      zipInput[file.relPath] = data;
    }
  }

  const zipped = zipSync(zipInput, { level: 6 });
  return {
    buffer: zipped,
    filename: `${slug}-${versionLabel}.zip`,
    contentType: "application/zip",
  };
}

export async function getDerivativeTree(gameId: number): Promise<{
  root: TreeNode | null;
  totalNodes: number;
  directChildrenCount: number;
  parentNode: {
    id: number;
    title: string;
    authorId: number;
    authorNickname: string;
  } | null;
}> {
  if (isLocalPreviewDemo()) {
    if (gameId !== 1) {
      return { root: null, totalNodes: 0, directChildrenCount: 0, parentNode: null };
    }
    return {
      root: {
        id: 1,
        title: PREVIEW_SAMPLE_GAME.title,
        authorId: 1,
        authorNickname: PREVIEW_SAMPLE_GAME.authorNickname,
        parentId: null,
        rootId: 1,
        depth: 0,
        licenseCode: PREVIEW_SAMPLE_GAME.licenseCode,
        distributionMode: "web_hosted",
        changeSummary: "",
        children: [],
      },
      totalNodes: 1,
      directChildrenCount: 0,
      parentNode: null,
    };
  }
  const [target] = await db
    .select({
      id: games.id,
      rootId: games.rootId,
      parentId: games.parentId,
    })
    .from(games)
    .where(eq(games.id, gameId))
    .limit(1);

  if (!target) {
    return {
      root: null,
      totalNodes: 0,
      directChildrenCount: 0,
      parentNode: null,
    };
  }

  const rootId = target.rootId ?? target.id;
  const rows = await db
    .select({
      id: games.id,
      title: games.title,
      authorId: games.authorId,
      authorNickname: users.nickname,
      parentId: games.parentId,
      rootId: games.rootId,
      depth: games.depth,
      licenseCode: games.licenseCode,
      distributionMode: games.distributionMode,
      changeSummary: games.changeSummary,
    })
    .from(games)
    .innerJoin(users, eq(games.authorId, users.id))
    .where(
      and(
        eq(games.status, "live"),
        or(eq(games.id, rootId), eq(games.rootId, rootId))
      )
    )
    .orderBy(asc(games.depth), asc(games.createdAt));

  const map = new Map<number, TreeNode>();
  for (const r of rows) {
    map.set(r.id, { ...r, children: [] });
  }

  let root: TreeNode | null = null;
  for (const node of map.values()) {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node);
    } else if (node.id === rootId) {
      root = node;
    }
  }

  const currentNode = map.get(gameId);
  const parentNode =
    target.parentId && map.has(target.parentId)
      ? {
          id: map.get(target.parentId)!.id,
          title: map.get(target.parentId)!.title,
          authorId: map.get(target.parentId)!.authorId,
          authorNickname: map.get(target.parentId)!.authorNickname,
        }
      : null;

  return {
    root,
    totalNodes: rows.length,
    directChildrenCount: currentNode?.children.length ?? 0,
    parentNode,
  };
}

export async function getAuthorProfile(userId: number) {
  const [author] = await db
    .select({
      id: users.id,
      nickname: users.nickname,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!author) return null;

  const authoredGames = await db
    .select({
      id: games.id,
      title: games.title,
      description: games.description,
      licenseCode: games.licenseCode,
      parentId: games.parentId,
      createdAt: games.createdAt,
    })
    .from(games)
    .where(and(eq(games.authorId, userId), eq(games.status, "live")))
    .orderBy(desc(games.createdAt));

  let totalDerivatives = 0;
  if (authoredGames.length > 0) {
    const gameIds = authoredGames.map((g) => g.id);
    const [cnt] = await db
      .select({ total: sql<number>`count(*)::int` })
      .from(games)
      .where(and(inArray(games.parentId, gameIds), eq(games.status, "live")));
    totalDerivatives = cnt?.total ?? 0;
  }

  return { author, authoredGames, totalDerivatives };
}
