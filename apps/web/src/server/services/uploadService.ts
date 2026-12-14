import { db, games, gameVersions } from "@opengame/db";
import {
  AppError,
  validateDerivativeLicense,
  type AssetLicense,
  type CodeLicense,
  type DistributionMode,
  type MobileState,
} from "@opengame/shared";
import { getStorageProvider } from "@opengame/storage";
import { eq } from "drizzle-orm";
import type { SessionUser } from "./authService";
import { scanUploadedPackage } from "./scanner";
import { validateCoverImage } from "./cover";
import { recordEvent } from "./eventService";

function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 7);
  return base ? `${base}-${rand}` : `game-${rand}`;
}

export async function publishUploadedGame(params: {
  user: SessionUser;
  filename: string;
  fileBuffer: Uint8Array;
  coverFile?: { filename: string; buffer: Uint8Array } | null;
  title: string;
  description: string;
  distributionMode: DistributionMode;
  platforms: string[];
  runInstructions: string;
  repoUrl: string;
  licenseCode: CodeLicense;
  licenseAssets: AssetLicense;
  mobileState: MobileState;
  aiToolsRaw: string;
  manualParentIdRaw: string;
  changeSummary: string;
}) {
  const pkg = scanUploadedPackage(
    params.filename,
    params.fileBuffer,
    params.distributionMode
  );
  const validatedCover = params.coverFile
    ? validateCoverImage(params.coverFile.filename, params.coverFile.buffer)
    : null;

  let parentId: number | null = null;
  if (params.manualParentIdRaw && /^\d+$/.test(params.manualParentIdRaw)) {
    parentId = Number(params.manualParentIdRaw);
  } else if (pkg.detectedParentId) {
    parentId = pkg.detectedParentId;
  }

  let rootId: number | null = null;
  let depth = 0;

  if (parentId) {
    const [parentGame] = await db
      .select({
        id: games.id,
        rootId: games.rootId,
        depth: games.depth,
        licenseCode: games.licenseCode,
        licenseAssets: games.licenseAssets,
      })
      .from(games)
      .where(eq(games.id, parentId))
      .limit(1);

    if (!parentGame) {
      throw AppError.validation(`找不到编号为 #${parentId} 的原作`);
    }

    validateDerivativeLicense({
      parentLicenseCode: parentGame.licenseCode,
      parentLicenseAssets: parentGame.licenseAssets,
      childLicenseCode: params.licenseCode,
      childLicenseAssets: params.licenseAssets,
    });

    rootId = parentGame.rootId ?? parentGame.id;
    depth = parentGame.depth + 1;
  }

  const aiTools = params.aiToolsRaw
    ? params.aiToolsRaw
        .split(/[,，、]/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 5)
    : [];

  const isAutoLive = params.user.role === "admin";
  const versionLabel = "v1";
  const storage = getStorageProvider();
  let writtenPrefix: string | null = null;
  let writtenCoverPrefix: string | null = null;

  try {
    const result = await db.transaction(async (tx) => {
      const [createdGame] = await tx
        .insert(games)
        .values({
          slug: makeSlug(params.title),
          title: params.title,
          authorId: params.user.id,
          description: params.description,
          licenseCode: params.licenseCode,
          licenseAssets: params.licenseAssets,
          parentId,
          rootId,
          depth,
          changeSummary: parentId ? params.changeSummary : "",
          distributionMode: params.distributionMode,
          platforms: params.platforms,
          runInstructions: params.runInstructions,
          repoUrl: params.repoUrl || null,
          mobileState:
            params.distributionMode === "downloadable"
              ? "pc_only"
              : params.mobileState,
          inputs:
            params.distributionMode === "web_hosted" &&
            params.mobileState === "native"
              ? ["keyboard", "mouse", "touch"]
              : ["keyboard", "mouse"],
          aiTools,
          status: isAutoLive ? "live" : "review",
        })
        .returning();

      const prefix = `${createdGame.id}/${versionLabel}`;
      await storage.putFiles(prefix, pkg.files);
      writtenPrefix = prefix;

      let coverUrl: string | null = null;
      if (validatedCover) {
        const coverPrefix = `media/covers/${createdGame.id}`;
        await storage.putFiles(
          coverPrefix,
          new Map([[validatedCover.filename, validatedCover.buffer]])
        );
        writtenCoverPrefix = coverPrefix;
        coverUrl = `/api/media/covers/${createdGame.id}/${validatedCover.filename}`;
      }

      const [createdVersion] = await tx
        .insert(gameVersions)
        .values({
          gameId: createdGame.id,
          versionLabel,
          major: 1,
          filePath: prefix,
          sizeBytes: pkg.totalBytes,
          fileCount: pkg.fileCount,
          externalHosts: pkg.externalHosts,
          reviewedBy: isAutoLive ? params.user.id : null,
          liveAt: isAutoLive ? new Date() : null,
        })
        .returning();

      await tx
        .update(games)
        .set({
          currentVersionId: createdVersion.id,
          rootId: rootId ?? createdGame.id,
          cover: coverUrl,
        })
        .where(eq(games.id, createdGame.id));

      return {
        gameId: createdGame.id,
        status: createdGame.status,
      };
    });

    void recordEvent({
      name: "upload_done",
      userId: params.user.id,
      payload: {
        gameId: result.gameId,
        parentId,
        sizeBytes: pkg.totalBytes,
        fileCount: pkg.fileCount,
      },
    });

    return {
      ...result,
      detectedParentId: pkg.detectedParentId,
      externalHosts: pkg.externalHosts,
    };
  } catch (err) {
    // Clean up orphaned storage files if DB transaction rolled back
    if (writtenPrefix) {
      await storage.deletePrefix(writtenPrefix).catch(() => {});
    }
    if (writtenCoverPrefix) {
      await storage.deletePrefix(writtenCoverPrefix).catch(() => {});
    }
    throw err;
  }
}
