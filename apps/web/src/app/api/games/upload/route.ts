import { NextRequest, NextResponse } from "next/server";
import { AppError, uploadMetaSchema } from "@opengame/shared";
import { handleApiError } from "@/server/http";
import { getCurrentUser } from "@/server/services/authService";
import { publishUploadedGame } from "@/server/services/uploadService";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      throw AppError.unauthorized("请先登录后再上传作品");
    }

    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      throw AppError.validation("请选择要上传的 .html 或 .zip 文件");
    }

    const platformsRaw = String(form.get("platforms") || "").trim();
    const platforms = platformsRaw
      ? platformsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    const meta = uploadMetaSchema.parse({
      title: String(form.get("title") || ""),
      description: String(form.get("description") || ""),
      distributionMode: String(form.get("distributionMode") || "web_hosted"),
      platforms,
      runInstructions: String(form.get("runInstructions") || ""),
      repoUrl: String(form.get("repoUrl") || ""),
      licenseCode: String(form.get("licenseCode") || "MIT"),
      licenseAssets: String(form.get("licenseAssets") || "CC BY 4.0"),
      mobileState: String(form.get("mobileState") || "pc_only"),
      aiTools: String(form.get("aiTools") || ""),
      parentId: String(form.get("parentId") || ""),
      changeSummary: String(form.get("changeSummary") || ""),
      declaration: form.get("declaration") === "true",
    });

    const buffer = new Uint8Array(await file.arrayBuffer());
    const coverEntry = form.get("cover");
    const coverFile =
      coverEntry instanceof File && coverEntry.size > 0
        ? {
            filename: coverEntry.name,
            buffer: new Uint8Array(await coverEntry.arrayBuffer()),
          }
        : null;

    const result = await publishUploadedGame({
      user,
      filename: file.name,
      fileBuffer: buffer,
      coverFile,
      title: meta.title,
      description: meta.description,
      distributionMode: meta.distributionMode,
      platforms: meta.platforms,
      runInstructions: meta.runInstructions,
      repoUrl: meta.repoUrl,
      licenseCode: meta.licenseCode,
      licenseAssets: meta.licenseAssets,
      mobileState: meta.mobileState,
      aiToolsRaw: meta.aiTools,
      manualParentIdRaw: meta.parentId,
      changeSummary: meta.changeSummary,
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    return handleApiError(err, "POST /api/games/upload");
  }
}
