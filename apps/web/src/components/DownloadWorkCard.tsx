"use client";

import { useState } from "react";
import {
  Download,
  ExternalLink,
  Terminal,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import type {
  RatingSummary,
  TagItem,
} from "@/server/services/ratingService";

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
        setRatingMsg({ type: "ok", text: "已记录。可以随时回来改。" });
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
      <div className="overflow-hidden rounded-lg border border-[var(--line-strong)] bg-[#17181b] text-[#f2f3f5]">
        {cover && (
          <div className="relative aspect-[21/9] w-full overflow-hidden border-b border-white/10 bg-[#131417]">
            <img
              src={cover}
              alt={title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <div className="font-mono-num text-[12px] text-white/55">
                {versionLabel} · {fileCount} 个文件 · {formatSize(sizeBytes)}
              </div>
              <h2 className="text-[18px] font-semibold tracking-tight text-white">
                下载《{title}》，在本地运行
              </h2>
              {platforms.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {platforms.map((p) => (
                    <span
                      key={p}
                      className="rounded border border-white/15 px-2 py-0.5 text-[11px] text-white/75"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <a
                href={`/api/games/${gameId}/download?format=zip`}
                onClick={() => setDownloaded(true)}
                className="inline-flex items-center gap-2 rounded-md bg-white px-4 py-2 text-[13px] font-semibold text-[#16171a] hover:bg-white/90 transition"
              >
                <Download className="h-4 w-4" />
                <span>下载作品包 · {formatSize(sizeBytes)}</span>
              </a>
              {repoUrl && (
                <a
                  href={repoUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-md border border-white/20 px-3.5 py-2 text-[13px] font-medium text-white/85 hover:border-white/40 hover:text-white transition"
                >
                  <span>仓库</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 space-y-2">
            <div className="inline-flex items-center gap-1.5 font-mono-num text-[11px] uppercase tracking-[0.12em] text-white/55">
              <Terminal className="h-3.5 w-3.5" />
              <span>本地运行</span>
            </div>
            {runInstructions ? (
              <pre className="whitespace-pre-wrap break-words font-mono-num text-[12px] leading-relaxed text-white/80">
                {runInstructions}
              </pre>
            ) : (
              <p className="text-[12px] leading-relaxed text-white/60">
                解压后按 README 的说明启动。跑不起来，请把错误信息反馈给我们。
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Unboxed editorial rating strip (consistent with GamePlayer) */}
      <div className="border-b border-[var(--line)] pb-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--muted)]">
          <span>
            {initialSummary.totalRatings > 0 ? (
              <>
                好评率{" "}
                <span className="font-mono-num font-medium text-[var(--fg)]">
                  {initialSummary.recommendRate}%
                </span>
                <span className="mx-1 text-[var(--line-strong)]">·</span>
                <span className="font-mono-num">
                  {initialSummary.totalRatings}
                </span>{" "}
                人评价
              </>
            ) : (
              "还没有评价。跑起来之后，回来说说你的看法。"
            )}
          </span>
          {!downloaded && (
            <button
              type="button"
              onClick={() => setDownloaded(true)}
              className="font-medium text-[var(--fg)] underline-offset-4 hover:underline cursor-pointer"
            >
              我跑过了，直接评价
            </button>
          )}
        </div>

        {downloaded && (
          <div className="space-y-4 border-t border-[var(--line)] pt-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[13px] text-[var(--fg)]">
                你会推荐这款作品吗？
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRecommend(true)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium transition cursor-pointer ${
                    recommend === true
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                  }`}
                >
                  <ThumbsUp className="h-3.5 w-3.5" />
                  <span>推荐</span>
                </button>
                <button
                  type="button"
                  onClick={() => setRecommend(false)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] font-medium transition cursor-pointer ${
                    recommend === false
                      ? "border-[var(--warn)] bg-[var(--warn-soft)] text-[var(--warn)]"
                      : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                  }`}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                  <span>不推荐</span>
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-[12px] text-[var(--muted)]">
                <span>标签（最多 3 个）</span>
                <span className="font-mono-num">{selectedTags.length} / 3</span>
              </div>
              <div className="flex flex-wrap gap-1.5 text-[12px]">
                {[...posTags, ...negTags, ...issueTags].map((tag) => {
                  const active = selectedTags.includes(tag.id);
                  const activeClass =
                    tag.polarity === "pos"
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium"
                      : tag.polarity === "neg"
                      ? "border-[var(--warn)] bg-[var(--warn-soft)] text-[var(--warn)] font-medium"
                      : "border-[var(--fg)] bg-[var(--fg)] text-white font-medium";

                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`rounded-md border px-2.5 py-1 transition cursor-pointer ${
                        active
                          ? activeClass
                          : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitRating}
                className="rounded-md bg-[var(--fg)] px-3.5 py-1.5 text-[12px] font-medium text-white transition hover:opacity-85 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "提交中…" : "提交评价"}
              </button>
              {ratingMsg && (
                <span
                  className={`text-[12px] ${
                    ratingMsg.type === "ok"
                      ? "text-[var(--accent)]"
                      : "text-[var(--danger)]"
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
