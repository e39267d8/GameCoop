"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Download, GitBranch, Image as ImageIcon, Play, Upload } from "lucide-react";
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

function Section({
  index,
  title,
  hint,
  children,
}: {
  index: string;
  title: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-t border-[var(--line)] pt-7">
      <div className="mb-5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="font-mono-num text-[11px] text-[var(--line-strong)]">
          {index}
        </span>
        <h2 className="text-[15px] font-semibold tracking-tight text-[var(--fg)]">
          {title}
        </h2>
        {hint && (
          <span className="text-[12px] text-[var(--muted)]">{hint}</span>
        )}
      </div>
      <div className="space-y-5">{children}</div>
    </section>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <label className="mb-1.5 block text-[13px] font-medium text-[var(--fg)]">
      {children}
    </label>
  );
}

function Hint({ children }: { children: React.ReactNode }) {
  return (
    <p className="mt-1.5 text-[12px] leading-relaxed text-[var(--muted)]">
      {children}
    </p>
  );
}

export function UploadForm({ parent }: { parent: ParentInfo | null }) {
  const router = useRouter();

  const codeLocked = parent?.licenseCode === "GPL-3.0";
  const assetLocked = parent?.licenseAssets === "CC BY-SA 4.0";

  const [distributionMode, setDistributionMode] =
    useState<DistributionMode>("web_hosted");
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverInputRef = useRef<HTMLInputElement>(null);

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

  const pickCover = (selected: File | null) => {
    setCoverFile(selected);
    setCoverPreview(selected ? URL.createObjectURL(selected) : null);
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
      <div className="space-y-4 border-t border-[var(--line)] pt-8">
        <h2 className="text-[17px] font-semibold text-[var(--fg)]">
          {success.status === "live" ? "作品已上线" : "已提交，等待审核"}
        </h2>
        <p className="text-[13px] leading-[1.8] text-[var(--muted)]">
          {success.status === "live"
            ? `作品 #${success.gameId} 已经可以访问，正在跳转。`
            : `作品 #${success.gameId} 已通过安全扫描，人工审核通常一天内完成。`}
        </p>
        <div className="flex gap-2.5 pt-1">
          <Link
            href={`/g/${success.gameId}`}
            className="rounded-md bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-white"
          >
            查看作品
          </Link>
          <Link
            href="/"
            className="rounded-md border border-[var(--line)] px-4 py-2 text-[13px] font-medium text-[var(--fg)]"
          >
            返回首页
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-8">
      {parent && (
        <div className="flex flex-wrap items-center gap-2 border-l-2 border-[var(--accent)] pl-3 text-[13px] text-[var(--muted)]">
          <GitBranch className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
          <span>
            衍生自《<strong className="font-medium text-[var(--fg)]">{parent.title}</strong>
            》· {parent.authorNickname}
          </span>
        </div>
      )}

      <Section index="01" title="作品" hint="别人最先看到的东西">
        <div>
          <Label>分发方式</Label>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setDistributionMode("web_hosted")}
              className={`rounded-md border p-3.5 text-left transition cursor-pointer ${
                distributionMode === "web_hosted"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]/60"
                  : "border-[var(--line)] hover:border-[var(--line-strong)]"
              }`}
            >
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--fg)]">
                <Play className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>网页即玩</span>
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">
                浏览器打开就能玩。根目录需要 index.html。
              </p>
            </button>

            <button
              type="button"
              onClick={() => setDistributionMode("downloadable")}
              className={`rounded-md border p-3.5 text-left transition cursor-pointer ${
                distributionMode === "downloadable"
                  ? "border-[var(--accent)] bg-[var(--accent-soft)]/60"
                  : "border-[var(--line)] hover:border-[var(--line-strong)]"
              }`}
            >
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--fg)]">
                <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>下载运行</span>
              </div>
              <p className="mt-1 text-[12px] leading-relaxed text-[var(--muted)]">
                引擎工程或本地程序，整包下载，不要求 index.html。
              </p>
            </button>
          </div>
        </div>

        <div>
          <Label>文件或工程包</Label>
          <div
            role="button"
            tabIndex={0}
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const dropped = e.dataTransfer.files?.[0];
              if (dropped) setFile(dropped);
            }}
            className={`flex cursor-pointer items-center justify-center rounded-md border border-dashed px-4 py-7 text-center transition ${
              dragging
                ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                : file
                  ? "border-[var(--accent)]/50 bg-[var(--accent-soft)]/40"
                  : "border-[var(--line-strong)] bg-[var(--bg)] hover:border-[var(--accent)]/60"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept={
                distributionMode === "web_hosted"
                  ? ".html,.htm,.zip"
                  : ".zip,.py,.blend,.html,.js,.ts,.gd,.cs,.cpp,.lua,.md"
              }
              onChange={(e) => setFile(e.target.files?.[0] || null)}
              className="hidden"
            />
            {file ? (
              <div className="space-y-1">
                <p className="text-[13px] font-medium text-[var(--fg)]">
                  {file.name}
                </p>
                <p className="font-mono-num text-[12px] text-[var(--muted)]">
                  {(file.size / 1024 / 1024).toFixed(1)} MB · 点击更换
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Upload className="mx-auto h-5 w-5 text-[var(--muted)]" />
                <p className="text-[13px] text-[var(--fg)]">
                  拖入文件，或点击选择
                </p>
                <p className="text-[12px] text-[var(--muted)]">
                  {distributionMode === "web_hosted"
                    ? ".html 或 .zip，上限 50 MB"
                    : "源码、脚本、3D 工程，上限 50 MB"}
                </p>
              </div>
            )}
          </div>
          <Hint>
            {distributionMode === "web_hosted"
              ? "Vite / Three.js 工程请打包 dist 目录后上传。"
              : "暂不托管 .exe / .dll，安装包请附仓库链接。"}
          </Hint>
        </div>

        {distributionMode === "downloadable" && (
          <div className="space-y-4 border-l-2 border-[var(--line)] pl-4">
            <div>
              <Label>运行环境</Label>
              <div className="flex flex-wrap gap-1.5">
                {TARGET_PLATFORMS.map((p) => {
                  const active = platforms.includes(p);
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => togglePlatform(p)}
                      className={`rounded-md border px-2.5 py-1 text-[12px] transition cursor-pointer ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--line)] text-[var(--fg)] hover:border-[var(--accent)]"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <Label>本地运行</Label>
              <textarea
                rows={3}
                maxLength={2000}
                value={runInstructions}
                onChange={(e) => setRunInstructions(e.target.value)}
                placeholder={
                  "1. 安装 Blender 4.2+\n2. 解压后打开 scene.blend\n3. 或运行 blender --python build.py"
                }
                className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 font-mono-num text-[12px] leading-relaxed outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>
        )}

        <div>
          <Label>标题</Label>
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
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <Label>一句话介绍</Label>
          <textarea
            rows={2}
            maxLength={400}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="会显示在作品卡片上，一到两句就够"
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] leading-relaxed outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div>
          <Label>封面图（选填）</Label>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => coverInputRef.current?.click()}
              className="flex h-[72px] w-32 shrink-0 items-center justify-center overflow-hidden rounded-md border border-dashed border-[var(--line-strong)] bg-[var(--bg)] text-[var(--muted)] transition hover:border-[var(--accent)]/60 cursor-pointer"
            >
              {coverPreview ? (
                <img
                  src={coverPreview}
                  alt="封面预览"
                  className="h-full w-full object-cover"
                />
              ) : (
                <ImageIcon className="h-4 w-4" />
              )}
            </button>
            <div>
              <input
                ref={coverInputRef}
                type="file"
                accept=".png,.jpg,.jpeg,.webp,.gif"
                onChange={(e) => pickCover(e.target.files?.[0] || null)}
                className="hidden"
              />
              <p className="text-[12px] leading-relaxed text-[var(--muted)]">
                16:9 横图，PNG / JPG / WebP，上限 5 MB。
                <br />
                不传则用作品标题生成一张占位图。
              </p>
              {coverFile && (
                <button
                  type="button"
                  onClick={() => pickCover(null)}
                  className="mt-1 text-[12px] text-[var(--muted)] underline underline-offset-2 hover:text-[var(--fg)] cursor-pointer"
                >
                  移除封面
                </button>
              )}
            </div>
          </div>
        </div>
      </Section>

      <Section index="02" title="来源与署名" hint="让别人能顺着这条线找到原作">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>原作编号（选填）</Label>
            <input
              type="text"
              value={parentId}
              onChange={(e) => setParentId(e.target.value.replace(/\D/g, ""))}
              disabled={Boolean(parent)}
              placeholder="例如 1024"
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)] disabled:opacity-60"
            />
            <Hint>留空时会自动读取代码里的署名注释。</Hint>
          </div>

          <div>
            <Label>用到的 AI 工具（选填）</Label>
            <input
              type="text"
              value={aiTools}
              onChange={(e) => setAiTools(e.target.value)}
              placeholder="例如：Claude, Cursor, 即梦"
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)]"
            />
            <Hint>只作标注，不影响排名。</Hint>
          </div>
        </div>

        {parentId.trim() !== "" && (
          <div>
            <Label>这次改了什么</Label>
            <input
              type="text"
              maxLength={200}
              value={changeSummary}
              onChange={(e) => setChangeSummary(e.target.value)}
              placeholder="会显示在衍生树节点上，例如：换成猫咪主题，加了双人模式"
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)]"
            />
          </div>
        )}

        <div>
          <Label>开源仓库（选填）</Label>
          <input
            type="url"
            value={repoUrl}
            onChange={(e) => setRepoUrl(e.target.value)}
            placeholder="https://github.com/..."
            className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[14px] outline-none focus:border-[var(--accent)]"
          />
        </div>
      </Section>

      <Section index="03" title="授权" hint="协议一旦发布不可更改">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label>代码协议{codeLocked ? "（随原作）" : ""}</Label>
            <select
              value={licenseCode}
              disabled={codeLocked}
              onChange={(e) => setLicenseCode(e.target.value)}
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[13px] disabled:opacity-60"
            >
              <option value="MIT">MIT</option>
              <option value="Apache-2.0">Apache-2.0</option>
              <option value="GPL-3.0">GPL-3.0</option>
            </select>
          </div>

          <div>
            <Label>素材协议{assetLocked ? "（随原作）" : ""}</Label>
            <select
              value={licenseAssets}
              disabled={assetLocked}
              onChange={(e) => setLicenseAssets(e.target.value)}
              className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[13px] disabled:opacity-60"
            >
              <option value="CC BY 4.0">CC BY 4.0</option>
              <option value="CC BY-SA 4.0">CC BY-SA 4.0</option>
              <option value="CC0-1.0">CC0-1.0</option>
            </select>
          </div>

          {distributionMode === "web_hosted" && (
            <div>
              <Label>手机支持</Label>
              <select
                value={mobileState}
                onChange={(e) =>
                  setMobileState(
                    e.target.value as "native" | "overlay" | "pc_only"
                  )
                }
                className="w-full rounded-md border border-[var(--line)] bg-[var(--bg)] px-3 py-2 text-[13px]"
              >
                <option value="native">手机可玩</option>
                <option value="overlay">需虚拟键位</option>
                <option value="pc_only">仅电脑</option>
              </select>
            </div>
          )}
        </div>
      </Section>

      <Section index="04" title="发布">
        <label className="flex cursor-pointer items-start gap-2.5 rounded-md border border-[var(--line)] bg-[var(--bg)] p-3.5 text-[12px] leading-relaxed text-[var(--muted)]">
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
          <div className="rounded-md border border-red-200 bg-[var(--danger-soft)] p-3 text-[12px] text-[var(--danger)]">
            {error}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-[var(--accent)] px-6 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-50 cursor-pointer"
          >
            {submitting ? "扫描中…" : "发布作品"}
          </button>
          <p className="text-[12px] text-[var(--muted)]">
            发布前会经过人工审核，通常一天内处理。
          </p>
        </div>
      </Section>
    </form>
  );
}
