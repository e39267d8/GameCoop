"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Download, GitBranch, Play } from "lucide-react";
import {
  TARGET_PLATFORMS,
  type DistributionMode,
} from "@opengame/shared";

interface ParentInfo {
  id: number;
  title: string;
  authorNickname: string;
  licenseCode: string;
  licenseAssets: string;
}

export function UploadForm({ parent }: { parent: ParentInfo | null }) {
  const router = useRouter();

  const codeLocked = parent?.licenseCode === "GPL-3.0";
  const assetLocked = parent?.licenseAssets === "CC BY-SA 4.0";

  const [distributionMode, setDistributionMode] =
    useState<DistributionMode>("web_hosted");
  const [file, setFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [platforms, setPlatforms] = useState<string[]>([]);
  const [runInstructions, setRunInstructions] = useState("");
  const [repoUrl, setRepoUrl] = useState("");
  const [licenseCode, setLicenseCode] = useState(
    codeLocked ? "GPL-3.0" : "MIT"
  );
  const [licenseAssets, setLicenseAssets] = useState(
    assetLocked ? "CC BY-SA 4.0" : "CC BY 4.0"
  );
  const [mobileState, setMobileState] = useState<
    "native" | "overlay" | "pc_only"
  >("pc_only");
  const [parentId, setParentId] = useState(parent ? String(parent.id) : "");
  const [changeSummary, setChangeSummary] = useState("");
  const [aiTools, setAiTools] = useState("");
  const [declaration, setDeclaration] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState<{
    gameId: number;
    status: string;
  } | null>(null);

  const togglePlatform = (p: string) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("请先选择作品文件或工程包");
      return;
    }
    setSubmitting(true);
    setError("");

    try {
      const form = new FormData();
      form.append("file", file);
      if (coverFile) {
        form.append("cover", coverFile);
      }
      form.append("title", title);
      form.append("description", description);
      form.append("distributionMode", distributionMode);
      form.append("platforms", platforms.join(","));
      form.append("runInstructions", runInstructions);
      form.append("repoUrl", repoUrl);
      form.append("licenseCode", licenseCode);
      form.append("licenseAssets", licenseAssets);
      form.append("mobileState", mobileState);
      form.append("parentId", parentId);
      form.append("changeSummary", changeSummary);
      form.append("aiTools", aiTools);
      form.append("declaration", declaration ? "true" : "false");

      const res = await fetch("/api/games/upload", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "发布失败");
      } else {
        setSuccess({ gameId: json.gameId, status: json.status });
        if (json.status === "live") {
          setTimeout(() => router.push(`/g/${json.gameId}`), 1200);
        }
      }
    } catch {
      setError("网络异常，请重试");
    } finally {
      setSubmitting(false);
    }
  };

  if (success) {
    return (
      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6 space-y-4">
        <h2 className="text-lg font-bold text-[var(--accent)]">
          {success.status === "live" ? "作品已发布" : "已提交，等待审核"}
        </h2>
        <p className="text-sm text-[var(--muted)] leading-relaxed">
          {success.status === "live"
            ? `作品 #${success.gameId} 已上线，正在跳转作品页。`
            : `作品 #${success.gameId} 已通过安全扫描，审核通常在一天内完成。`}
        </p>
        <div className="flex gap-2.5">
          <Link
            href={`/g/${success.gameId}`}
            className="rounded-md bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white"
          >
            查看作品
          </Link>
          <Link
            href="/"
            className="rounded-md border border-[var(--line)] px-4 py-2 text-xs font-medium"
          >
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 space-y-5"
    >
      {parent && (
        <div className="flex items-center gap-2 rounded-md border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-3.5 py-2.5 text-xs text-[var(--fg)]">
          <GitBranch className="h-4 w-4 shrink-0 text-[var(--accent)]" />
          <span>
            衍生自《<strong>{parent.title}</strong>》（{parent.authorNickname}）
          </span>
        </div>
      )}

      {/* Distribution Mode */}
      <div className="space-y-2">
        <label className="block text-xs font-semibold text-[var(--fg)]">
          分发方式
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setDistributionMode("web_hosted")}
            className={`rounded-md border p-3.5 text-left transition cursor-pointer ${
              distributionMode === "web_hosted"
                ? "border-[var(--accent)] bg-[var(--accent-soft)]/60"
                : "border-[var(--line)] bg-[var(--bg)] hover:border-[var(--line-strong)]"
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold text-sm text-[var(--fg)]">
              <Play className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>网页即玩</span>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
              浏览器打开就能玩。需要 HTML5 / Canvas / Three.js / WebGL，根目录含
              index.html。
            </p>
          </button>

          <button
            type="button"
            onClick={() => setDistributionMode("downloadable")}
            className={`rounded-md border p-3.5 text-left transition cursor-pointer ${
              distributionMode === "downloadable"
                ? "border-[var(--accent)] bg-[var(--accent-soft)]/60"
                : "border-[var(--line)] bg-[var(--bg)] hover:border-[var(--line-strong)]"
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold text-sm text-[var(--fg)]">
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>下载运行</span>
            </div>
            <p className="mt-1 text-xs text-[var(--muted)] leading-relaxed">
              Blender、Godot、Unity、Python 等工程，整包下载，不要求 index.html。
            </p>
          </button>
        </div>
      </div>

      {/* File Upload */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-[var(--fg)]">
          作品文件或工程包
        </label>
        <input
          type="file"
          required
          accept={
            distributionMode === "web_hosted"
              ? ".html,.htm,.zip"
              : ".zip,.py,.blend,.html,.js,.ts,.gd,.cs,.cpp,.lua,.md"
          }
          onChange={(e) => setFile(e.target.files?.[0] || null)}
          className="block w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
        />
        <p className="text-[11px] text-[var(--muted)]">
          {distributionMode === "web_hosted"
            ? "单个 .html 或 .zip，上限 50 MB。Vite / Three.js 工程请打包 dist 目录。"
            : "支持源码、脚本与 3D 工程，上限 50 MB。暂不托管 .exe / .dll，安装包请附仓库链接。"}
        </p>
      </div>

      {/* Cover Image */}
      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-[var(--fg)]">
          封面图（选填）
        </label>
        <div className="flex flex-wrap items-center gap-4">
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.gif"
            onChange={(e) => {
              const selected = e.target.files?.[0] || null;
              setCoverFile(selected);
              setCoverPreview(selected ? URL.createObjectURL(selected) : null);
            }}
            className="block flex-1 rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
          />
          {coverPreview && (
            <img
              src={coverPreview}
              alt="封面预览"
              className="h-14 w-24 rounded border border-[var(--line)] object-cover"
            />
          )}
        </div>
        <p className="text-[11px] text-[var(--muted)]">
          推荐 16:9 横图，PNG / JPG / WebP，上限 5 MB。
        </p>
      </div>

      {/* Title & Parent */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--fg)]">
            作品标题
          </label>
          <input
            type="text"
            required
            maxLength={60}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              distributionMode === "web_hosted"
                ? "例如：猫咪弹弹球 双人版"
                : "例如：雨后爱丁堡 3D 老城"
            }
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--fg)]">
            原作编号（选填）
          </label>
          <input
            type="text"
            value={parentId}
            onChange={(e) => setParentId(e.target.value.replace(/\D/g, ""))}
            disabled={Boolean(parent)}
            placeholder="留空会自动检测代码里的署名注释"
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)] disabled:opacity-60"
          />
        </div>
      </div>

      {parentId.trim() !== "" && (
        <div className="space-y-1.5 rounded-md border border-[var(--accent)]/25 bg-[var(--accent-soft)]/50 p-3.5">
          <label className="block text-xs font-semibold text-[var(--fg)]">
            这次改了什么
          </label>
          <input
            type="text"
            maxLength={200}
            value={changeSummary}
            onChange={(e) => setChangeSummary(e.target.value)}
            placeholder="会直接显示在衍生树节点上，例如：换成了猫咪主题，加了双人模式"
            className="w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
      )}

      <div className="space-y-1.5">
        <label className="block text-xs font-semibold text-[var(--fg)]">
          一句话介绍
        </label>
        <textarea
          rows={2}
          maxLength={400}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="会显示在作品卡片上"
          className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
        />
      </div>

      {distributionMode === "downloadable" && (
        <div className="space-y-4 rounded-md border border-[var(--line)] bg-[var(--bg)] p-4">
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-[var(--fg)]">
              运行环境
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TARGET_PLATFORMS.map((p) => {
                const active = platforms.includes(p);
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => togglePlatform(p)}
                    className={`rounded-md border px-2.5 py-1 text-xs transition cursor-pointer ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                        : "border-[var(--line)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--accent)]"
                    }`}
                  >
                    {p}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--fg)]">
              本地运行
            </label>
            <textarea
              rows={3}
              maxLength={2000}
              value={runInstructions}
              onChange={(e) => setRunInstructions(e.target.value)}
              placeholder={"1. 安装 Blender 4.2+\n2. 解压后打开 scene.blend 或运行 blender --python build.py"}
              className="w-full rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2 font-mono-num text-xs outline-none focus:border-[var(--accent)]"
            />
          </div>
        </div>
      )}

      {/* Licenses & Device */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--fg)]">
            代码协议{codeLocked ? "（随原作锁定）" : ""}
          </label>
          <select
            value={licenseCode}
            disabled={codeLocked}
            onChange={(e) => setLicenseCode(e.target.value)}
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
          >
            <option value="MIT">MIT</option>
            <option value="Apache-2.0">Apache-2.0</option>
            <option value="GPL-3.0">GPL-3.0</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--fg)]">
            素材协议{assetLocked ? "（随原作锁定）" : ""}
          </label>
          <select
            value={licenseAssets}
            disabled={assetLocked}
            onChange={(e) => setLicenseAssets(e.target.value)}
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
          >
            <option value="CC BY 4.0">CC BY 4.0</option>
            <option value="CC BY-SA 4.0">CC BY-SA 4.0</option>
            <option value="CC0-1.0">CC0-1.0</option>
          </select>
        </div>

        {distributionMode === "web_hosted" && (
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[var(--fg)]">
              手机支持
            </label>
            <select
              value={mobileState}
              onChange={(e) =>
                setMobileState(
                  e.target.value as "native" | "overlay" | "pc_only"
                )
              }
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-xs"
            >
              <option value="native">手机可玩</option>
              <option value="overlay">需虚拟键位</option>
              <option value="pc_only">仅电脑</option>
            </select>
          </div>
        )}
      </div>

      {/* Optional Repo & AI Tools */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--fg)]">
            开源仓库（选填）
          </label>
          <input
            type="url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/..."
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="block text-xs font-semibold text-[var(--fg)]">
            用到的 AI 工具（选填）
          </label>
          <input
            type="text"
            value={aiTools}
            onChange={(e) => setAiTools(e.target.value)}
            placeholder="例如：GPT, Claude, DeepSeek, Cursor"
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-sm outline-none focus:border-[var(--accent)]"
          />
        </div>
      </div>

      <label className="flex items-start gap-2.5 rounded-md border border-[var(--line)] bg-[var(--bg)] p-3 text-xs leading-relaxed cursor-pointer">
        <input
          type="checkbox"
          required
          checked={declaration}
          onChange={(e) => setDeclaration(e.target.checked)}
          className="mt-0.5"
        />
        <span>
          我确认代码和素材归我所有，或我有权按所选协议公开；并允许他人查看源码、下载，以及基于此作品继续创作。
        </span>
      </label>

      {error && (
        <div className="rounded-md border border-red-200 bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]">
          {error}
        </div>
      )}

      <div className="space-y-2">
        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-md bg-[var(--accent)] py-2.5 text-sm font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 transition cursor-pointer"
        >
          {submitting ? "正在扫描并发布…" : "发布"}
        </button>
        <p className="text-center text-[11px] text-[var(--muted)]">
          发布前会经过人工审核，通常一天内处理。
        </p>
      </div>
    </form>
  );
}
