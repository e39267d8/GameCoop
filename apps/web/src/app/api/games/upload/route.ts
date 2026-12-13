import { NextRequest, NextResponse } from "next/server";
import { db, games, gameVersions } from "@opengame/db";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import {
  scanUploadedFile,
  UploadValidationError,
  writeScannedPackageToDisk,
} from "@/lib/upload";
import { recordEvent } from "@/lib/events";

const ALLOWED_CODE_LICENSES = new Set(["MIT", "Apache-2.0", "GPL-3.0"]);
const ALLOWED_ASSET_LICENSES = new Set(["CC BY 4.0", "CC BY-SA 4.0", "CC0-1.0"]);
const ALLOWED_MOBILE_STATES = new Set(["native", "overlay", "pc_only"]);

function makeSlug(title: string): string {
  const base = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 7);
  return base ? `${base}-${rand}` : `game-${rand}`;
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "请先登录后再上传作品" }, { status: 401 });
  }

  try {
    const form = await req.formData();
    const file = form.get("file");
    const title = String(form.get("title") || "").trim().slice(0, 60);
    const description = String(form.get("description") || "")
      .trim()
      .slice(0, 400);
    const licenseCode = String(form.get("licenseCode") || "MIT");
    const licenseAssets = String(form.get("licenseAssets") || "CC BY 4.0");
    const mobileStateRaw = String(form.get("mobileState") || "pc_only");
    const aiToolsRaw = String(form.get("aiTools") || "").trim();
    const declaration = form.get("declaration") === "true";
    const manualParentRaw = String(form.get("parentId") || "").trim();

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "请选择要上传的 HTML 或 ZIP 文件" }, { status: 400 });
    }
    if (!title) {
      return NextResponse.json({ error: "请填写游戏标题" }, { status: 400 });
    }
    if (!declaration) {
      return NextResponse.json(
        { error: "请先勾选开源授权声明" },
        { status: 400 }
      );
    }
    if (
      !ALLOWED_CODE_LICENSES.has(licenseCode) ||
      !ALLOWED_ASSET_LICENSES.has(licenseAssets)
    ) {
      return NextResponse.json({ error: "不支持的开源协议选项" }, { status: 400 });
    }

    const mobileState = ALLOWED_MOBILE_STATES.has(mobileStateRaw)
      ? (mobileStateRaw as "native" | "overlay" | "pc_only")
      : "pc_only";

    const arrayBuf = await file.arrayBuffer();
    const pkg = scanUploadedFile(file.name, new Uint8Array(arrayBuf));

    // Resolve parent game (manual input takes precedence, else auto-detected from HTML comment)
    let parentId: number | null = null;
    if (manualParentRaw && /^\d+$/.test(manualParentRaw)) {
      parentId = Number(manualParentRaw);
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
        return NextResponse.json(
          { error: `找不到编号为 #${parentId} 的原作` },
          { status: 400 }
        );
      }

      // Enforce copyleft license compatibility
      if (parentGame.licenseCode === "GPL-3.0" && licenseCode !== "GPL-3.0") {
        return NextResponse.json(
          { error: "原作代码采用 GPL-3.0 协议，衍生作品代码必须保持 GPL-3.0" },
          { status: 400 }
        );
      }
      if (
        parentGame.licenseAssets === "CC BY-SA 4.0" &&
        licenseAssets !== "CC BY-SA 4.0"
      ) {
        return NextResponse.json(
          { error: "原作素材采用 CC BY-SA 4.0 协议，衍生作品素材必须保持 CC BY-SA 4.0" },
          { status: 400 }
        );
      }

      rootId = parentGame.rootId ?? parentGame.id;
      depth = parentGame.depth + 1;
    }

    const aiTools = aiToolsRaw
      ? aiToolsRaw
          .split(/[,，、]/)
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 5)
      : [];

    const isAutoLive = user.role === "admin";
    const [createdGame] = await db
      .insert(games)
      .values({
        slug: makeSlug(title),
        title,
        authorId: user.id,
        description,
        licenseCode,
        licenseAssets,
        parentId,
        rootId,
        depth,
        mobileState,
        inputs:
          mobileState === "native"
            ? ["keyboard", "mouse", "touch"]
            : ["keyboard", "mouse"],
        aiTools,
        status: isAutoLive ? "live" : "review",
      })
      .returning();

    const versionLabel = "v1";
    writeScannedPackageToDisk(createdGame.id, versionLabel, pkg);

    const [createdVersion] = await db
      .insert(gameVersions)
      .values({
        gameId: createdGame.id,
        versionLabel,
        major: 1,
        filePath: `${createdGame.id}/${versionLabel}`,
        sizeBytes: pkg.totalBytes,
        fileCount: pkg.fileCount,
        externalHosts: pkg.externalHosts,
        reviewedBy: isAutoLive ? user.id : null,
        liveAt: isAutoLive ? new Date() : null,
      })
      .returning();

    await db
      .update(games)
      .set({
        currentVersionId: createdVersion.id,
        rootId: rootId ?? createdGame.id,
      })
      .where(eq(games.id, createdGame.id));

    void recordEvent({
      name: "upload_done",
      userId: user.id,
      payload: {
        gameId: createdGame.id,
        parentId,
        sizeBytes: pkg.totalBytes,
        fileCount: pkg.fileCount,
      },
    });

    return NextResponse.json({
      ok: true,
      gameId: createdGame.id,
      status: createdGame.status,
      detectedParentId: pkg.detectedParentId,
      externalHosts: pkg.externalHosts,
    });
  } catch (err) {
    if (err instanceof UploadValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    return NextResponse.json(
      { error: "上传失败，请确认数据库已连接后重试" },
      { status: 500 }
    );
  }
}
