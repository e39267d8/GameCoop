import path from "node:path";
import { unzipSync } from "fflate";
import {
  ALLOWED_DOWNLOADABLE_EXTENSIONS,
  ALLOWED_STATIC_EXTENSIONS,
  AppError,
  MAX_UPLOAD_BYTES,
  TEXT_FILE_EXTENSIONS,
  type DistributionMode,
} from "@opengame/shared";

const API_KEY_PATTERNS: Array<{ label: string; regex: RegExp }> = [
  { label: "OpenAI / 兼容 API Key", regex: /\bsk-[A-Za-z0-9_-]{20,}\b/ },
  { label: "Anthropic API Key", regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/ },
  { label: "Google API Key", regex: /\bAIza[0-9A-Za-z_-]{35}\b/ },
  { label: "GitHub Token", regex: /\bgh[pousr]_[0-9A-Za-z]{36}\b/ },
  { label: "AWS Access Key", regex: /\bAKIA[0-9A-Z]{16}\b/ },
];

export interface ScannedPackage {
  files: Map<string, Uint8Array>;
  totalBytes: number;
  fileCount: number;
  externalHosts: string[];
  detectedParentId: number | null;
}

function normalizeRelPath(raw: string): string {
  const unified = raw.replace(/\\/g, "/").replace(/^\/+/, "");
  if (
    !unified ||
    unified.includes("..") ||
    unified.startsWith("/") ||
    /^[a-zA-Z]:/.test(unified)
  ) {
    throw AppError.validation(`包含不安全的文件路径：${raw}`);
  }
  return unified;
}

export function scanUploadedPackage(
  filename: string,
  buffer: Uint8Array,
  distributionMode: DistributionMode = "web_hosted"
): ScannedPackage {
  if (buffer.byteLength === 0) {
    throw AppError.validation("上传的文件为空");
  }
  if (buffer.byteLength > MAX_UPLOAD_BYTES) {
    throw AppError.validation("文件超过 50 MB 上限");
  }

  const lowerName = filename.toLowerCase();
  const rawFiles = new Map<string, Uint8Array>();
  const allowedExts =
    distributionMode === "downloadable"
      ? ALLOWED_DOWNLOADABLE_EXTENSIONS
      : ALLOWED_STATIC_EXTENSIONS;

  if (lowerName.endsWith(".zip")) {
    let entries: Record<string, Uint8Array>;
    try {
      entries = unzipSync(buffer);
    } catch {
      throw AppError.validation("无法解压 ZIP 文件，请检查压缩包是否完整");
    }

    const validPaths: Array<{ path: string; data: Uint8Array }> = [];
    for (const [entryPath, data] of Object.entries(entries)) {
      if (entryPath.endsWith("/")) continue;
      if (
        entryPath.includes("__MACOSX/") ||
        path.basename(entryPath).startsWith(".")
      ) {
        continue;
      }
      validPaths.push({ path: normalizeRelPath(entryPath), data });
    }

    if (validPaths.length === 0) {
      throw AppError.validation("ZIP 压缩包内没有有效文件");
    }

    const firstSegs = new Set(validPaths.map((p) => p.path.split("/")[0]));
    const allHaveSubpath = validPaths.every((p) => p.path.includes("/"));
    const stripPrefix =
      firstSegs.size === 1 && allHaveSubpath
        ? `${Array.from(firstSegs)[0]}/`
        : "";

    for (const item of validPaths) {
      const finalPath = stripPrefix
        ? item.path.slice(stripPrefix.length)
        : item.path;
      rawFiles.set(finalPath, item.data);
    }
  } else if (distributionMode === "web_hosted") {
    if (lowerName.endsWith(".html") || lowerName.endsWith(".htm")) {
      rawFiles.set("index.html", buffer);
    } else {
      throw AppError.validation(
        "网页即玩作品只支持上传单个 .html 文件或 .zip 压缩包"
      );
    }
  } else {
    // Downloadable mode: allow single allowed source/project file or .zip
    const safeName = normalizeRelPath(path.basename(filename));
    const singleExt = path.extname(safeName).toLowerCase();
    if (!allowedExts.has(singleExt)) {
      throw AppError.validation(
        `不支持的文件类型：${safeName}。请打包为 .zip 或上传受支持的开源工程文件`
      );
    }
    rawFiles.set(safeName, buffer);
  }

  if (distributionMode === "web_hosted" && !rawFiles.has("index.html")) {
    throw AppError.validation(
      "网页即玩作品的根目录必须包含 index.html（如打包了文件夹，请确保里面有 index.html）"
    );
  }

  let totalBytes = 0;
  const externalHostSet = new Set<string>();
  let detectedParentId: number | null = null;
  const decoder = new TextDecoder("utf-8", { fatal: false });

  for (const [relPath, data] of rawFiles.entries()) {
    totalBytes += data.byteLength;
    if (totalBytes > MAX_UPLOAD_BYTES) {
      throw AppError.validation("解压后总大小超过 50 MB 上限");
    }

    const ext = path.extname(relPath).toLowerCase();
    if (!allowedExts.has(ext)) {
      throw AppError.validation(
        distributionMode === "downloadable"
          ? `包含不支持或高风险文件类型：${relPath}（为安全起见暂不托管 .exe/.dll 等二进制可执行文件，请上传源码或通过 GitHub Releases 链接提供安装包）`
          : `包含不支持的文件类型：${relPath}（仅支持网页静态资源文件）`
      );
    }

    if (TEXT_FILE_EXTENSIONS.has(ext) && data.byteLength <= 2 * 1024 * 1024) {
      const text = decoder.decode(data);

      for (const pattern of API_KEY_PATTERNS) {
        if (pattern.regex.test(text)) {
          throw AppError.validation(
            `在 ${relPath} 中检测到疑似 ${pattern.label}。为防止泄露你的密钥，上传已被拦截，请删除密钥后再试。`
          );
        }
      }

      const urlRegex = /https?:\/\/([a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g;
      let match: RegExpExecArray | null;
      while ((match = urlRegex.exec(text)) !== null) {
        const host = match[1].toLowerCase();
        if (
          host !== "www.w3.org" &&
          host !== "gamecoop.org" &&
          host !== "gcoopbox.com"
        ) {
          externalHostSet.add(host);
        }
      }

      if (detectedParentId === null) {
        const parentMatch = /(?:opengame|gamecoop):parent=(\d+)/i.exec(text);
        if (parentMatch) {
          const parsed = Number(parentMatch[1]);
          if (Number.isInteger(parsed) && parsed > 0) {
            detectedParentId = parsed;
          }
        }
      }
    }
  }

  return {
    files: rawFiles,
    totalBytes,
    fileCount: rawFiles.size,
    externalHosts: Array.from(externalHostSet).slice(0, 50),
    detectedParentId,
  };
}
