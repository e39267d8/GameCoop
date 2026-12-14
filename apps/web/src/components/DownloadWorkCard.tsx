"use client";

import { useState } from "react";
import type { RatingSummary, TagItem } from "@/server/services/ratingService";

interface DownloadWorkCardProps {
  gameId: number;
  versionId: number;
  versionLabel: string;
  title: string;
  cover: string | null;
  platforms: string[];
  runInstructions: string;
  repoUrl: string | null;
  sizeBytes: number;
  fileCount: number;
  availableTags: TagItem[];
  initialSummary: RatingSummary;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getOrCreateDeviceId(): string {
  const key = "og_device_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(key, id);
  }
  document.cookie = `${key}=${id}; path=/; max-age=31536000; SameSite=Lax`;
  return id;
}

export function DownloadWorkCard({
  gameId,
  versionId,
  versionLabel,
  title,
  cover,
  platforms,
  runInstructions,
  repoUrl,
  sizeBytes,
  fileCount,
  availableTags,
  initialSummary,
}: DownloadWorkCardProps) {
  const [downloaded, setDownloaded] = useState(false);
  const [recommend, setRecommend] = useState<boolean | null>(null);
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [ratingMsg, setRatingMsg] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const toggleTag = (tagId: number) => {
    setSelectedTags((prev) => {
      if (prev.includes(tagId)) return prev.filter((id) => id !== tagId);
      if (prev.length >= 3) return prev;
      return [...prev, tagId];
    });
  };

  const handleSubmitRating = async () => {
    if (recommend === null) {
      setRatingMsg({ type: "err", text: "请先选择“推荐”或“不推荐”" });
      return;
    }
    setSubmitting(true);
    setRatingMsg(null);
    try {
      const deviceId = getOrCreateDeviceId();
      const res = await fetch(`/api/games/${gameId}/rate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId,
          versionId,
          recommend,
          tagIds: selectedTags,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setRatingMsg({ type: "err", text: json.error || "提交失败" });
      } else {
        setRatingMsg({ type: "ok", text: "评价已提交，感谢你的真实反馈！" });
      }
    } catch {
      setRatingMsg({ type: "err", text: "网络异常，提交失败" });
    } finally {
      setSubmitting(false);
    }
  };

  const posTags = availableTags.filter((t) => t.polarity === "pos");
  const negTags = availableTags.filter((t) => t.polarity === "neg");
  const issueTags = availableTags.filter((t) => t.polarity === "issue");

  return (
    <div className="space-y-4">
      {/* Steam-like Download & Run Panel */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-slate-100 shadow-sm">
        {cover && (
          <div className="relative aspect-[21/9] w-full overflow-hidden border-b border-slate-800 bg-slate-950">
            <img
              src={cover}
              alt={title}
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
          </div>
        )}
        <div className="p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-indigo-500/25 border border-indigo-400/40 px-2.5 py-0.5 text-xs font-medium text-indigo-200">
                本地下载运行作品
              </span>
              <span className="text-xs text-slate-400">
                版本 {versionLabel} · {fileCount} 个文件 · {formatSize(sizeBytes)}
              </span>
            </div>
            <h2 className="text-lg font-bold">下载《{title}》到你的电脑体验</h2>
            {platforms.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {platforms.map((p) => (
                  <span
                    key={p}
                    className="rounded-md bg-slate-700/80 px-2 py-0.5 text-xs text-slate-200"
                  >
                    {p}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={`/api/games/${gameId}/download?format=zip`}
              onClick={() => setDownloaded(true)}
              className="rounded-xl bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-90 transition"
            >
              一键下载作品包 ({formatSize(sizeBytes)})
            </a>
            {repoUrl && (
              <a
                href={repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-xl border border-slate-600 bg-slate-800/80 px-4 py-2.5 text-sm font-medium text-slate-200 hover:border-slate-400 transition"
              >
                开源仓库 / Releases ↗
              </a>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-700/80 bg-slate-950/60 p-4 space-y-1.5">
          <div className="text-xs font-semibold text-slate-300">
            如何在本地运行
          </div>
          {runInstructions ? (
            <pre className="whitespace-pre-wrap break-words font-mono text-xs leading-relaxed text-slate-300">
              {runInstructions}
            </pre>
          ) : (
            <p className="text-xs text-slate-400">
              下载并解压作品包，查看根目录内的 README 或源码文件按说明启动。
            </p>
          )}
        </div>
        </div>
      </div>

      {/* Rating Panel for Downloadable Works */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
          <span>
            {initialSummary.totalRatings > 0 ? (
              <>
                当前好评率{" "}
                <strong className="text-[var(--fg)]">
                  {initialSummary.recommendRate}%
                </strong>{" "}
                ({initialSummary.totalRatings} 人评价)
              </>
            ) : (
              "还没有玩家评价，下载体验后来说说感受吧"
            )}
          </span>
          {!downloaded && (
            <button
              type="button"
              onClick={() => setDownloaded(true)}
              className="text-[var(--accent)] hover:underline cursor-pointer"
            >
              我已经玩过，直接评价
            </button>
          )}
        </div>

        {downloaded && (
          <div className="space-y-3 border-t border-[var(--line)] pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[var(--muted)]">
                你会推荐这款作品吗？
              </span>
              <button
                type="button"
                onClick={() => setRecommend(true)}
                className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  recommend === true
                    ? "border-[var(--ok)] bg-[var(--ok-soft)] text-[var(--ok)]"
                    : "border-[var(--line)] bg-[var(--bg)] text-[var(--fg)]"
                }`}
              >
                👍 推荐
              </button>
              <button
                type="button"
                onClick={() => setRecommend(false)}
                className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                  recommend === false
                    ? "border-amber-600 bg-amber-50 text-amber-800"
                    : "border-[var(--line)] bg-[var(--bg)] text-[var(--fg)]"
                }`}
              >
                👎 不推荐
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5 text-xs">
              {posTags.map((tag) => {
                const active = selectedTags.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`rounded-full px-2.5 py-1 cursor-pointer ${
                      active
                        ? "bg-[var(--ok)] text-white"
                        : "bg-[var(--ok-soft)] text-[var(--ok)]"
                    }`}
                  >
                    {tag.name}
                  </button>
                );
              })}
              {negTags.map((tag) => {
                const active = selectedTags.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`rounded-full px-2.5 py-1 cursor-pointer ${
                      active
                        ? "bg-amber-600 text-white"
                        : "bg-amber-50 text-amber-800"
                    }`}
                  >
                    {tag.name}
                  </button>
                );
              })}
              {issueTags.map((tag) => {
                const active = selectedTags.includes(tag.id);
                return (
                  <button
                    key={tag.id}
                    type="button"
                    onClick={() => toggleTag(tag.id)}
                    className={`rounded-full border px-2.5 py-1 cursor-pointer ${
                      active
                        ? "border-slate-700 bg-slate-700 text-white"
                        : "border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]"
                    }`}
                  >
                    {tag.name}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitRating}
                className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "提交中..." : "提交评价"}
              </button>
              {ratingMsg && (
                <span
                  className={`text-xs ${
                    ratingMsg.type === "ok"
                      ? "text-[var(--ok)]"
                      : "text-red-600"
                  }`}
                >
                  {ratingMsg.text}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
