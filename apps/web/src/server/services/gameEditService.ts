import { db, games } from "@opengame/db";
import {
  AppError,
  type DistributionMode,
  type MobileState,
} from "@opengame/shared";
import { getStorageProvider } from "@opengame/storage";
import { eq } from "drizzle-orm";
import type { SessionUser } from "./authService";
import { validateCoverImage } from "./cover";

export interface EditableGame {
  id: number;
  title: string;
  description: string;
  authorId: number;
  distributionMode: DistributionMode;
  platforms: string[];
  runInstructions: string;
  repoUrl: string | null;
  cover: string | null;
  mobileState: MobileState;
  aiTools: string[];
  changeSummary: string;
  parentId: number | null;
}

export function canEditGame(
  user: SessionUser | null,
  authorId: number
): boolean {
  if (!user) return false;
  return (
    user.id === authorId || user.role === "admin" || user.role === "reviewer"
  );
}

export async function getEditableGame(
  id: number
): Promise<EditableGame | null> {
  const [row] = await db
    .select({
      id: games.id,
      title: games.title,
      description: games.description,
      authorId: games.authorId,
      distributionMode: games.distributionMode,
      platforms: games.platforms,
      runInstructions: games.runInstructions,
      repoUrl: games.repoUrl,
      cover: games.cover,
      mobileState: games.mobileState,
      aiTools: games.aiTools,
      changeSummary: games.changeSummary,
      parentId: games.parentId,
    })
    .from(games)
    .where(eq(games.id, id))
    .limit(1);

  return row ?? null;
}

function splitAiTools(raw: string): string[] {
  return raw
    ? raw
        .split(/[,，、]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5)
    : [];
}

export async function updateGameDetails(params: {
  user: SessionUser;
  gameId: number;
  title: string;
  description: string;
  runInstructions: string;
  repoUrl: string;
  aiToolsRaw: string;
  platforms: string[];
  mobileState: MobileState;
  changeSummary: string;
  coverFile?: { filename: string; buffer: Uint8Array } | null;
  removeCover?: boolean;
}) {
  const game = await getEditableGame(params.gameId);
  if (!game) {
    throw AppError.notFound("找不到该作品");
  }
  if (!canEditGame(params.user, game.authorId)) {
    throw AppError.forbidden("只能编辑自己的作品");
  }

  const storage = getStorageProvider();
  let cover = game.cover;

  if (params.coverFile) {
    const validated = validateCoverImage(
      params.coverFile.filename,
      params.coverFile.buffer
    );
    const prefix = `media/covers/${game.id}`;
    // 换封面时先清空旧文件，避免扩展名不同的旧图留在磁盘上
    await storage.deletePrefix(prefix).catch(() => {});
    await storage.putFiles(
      prefix,
      new Map([[validated.filename, validated.buffer]])
    );
    cover = `/api/media/covers/${game.id}/${validated.filename}?v=${Date.now()}`;
  } else if (params.removeCover) {
    await storage.deletePrefix(`media/covers/${game.id}`).catch(() => {});
    cover = null;
  }

  const [updated] = await db
    .update(games)
    .set({
      title: params.title,
      description: params.description,
      runInstructions: params.runInstructions,
      repoUrl: params.repoUrl || null,
      aiTools: splitAiTools(params.aiToolsRaw),
      platforms: params.platforms,
      mobileState:
        game.distributionMode === "downloadable"
          ? "pc_only"
          : params.mobileState,
      changeSummary: game.parentId ? params.changeSummary : "",
      cover,
      updatedAt: new Date(),
    })
    .where(eq(games.id, game.id))
    .returning({ id: games.id });

  return updated;
}
