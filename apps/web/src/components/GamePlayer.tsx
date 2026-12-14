"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Gamepad2,
  Info,
  Maximize2,
  RotateCcw,
  ThumbsDown,
  ThumbsUp,
} from "lucide-react";
import { getGameIframeUrl, getGamePlayOrigin } from "@/lib/config";
import type {
  RatingSummary,
  TagItem,
} from "@/server/services/ratingService";

interface GamePlayerProps {
  gameId: number;
  versionId: number;
  versionLabel: string;
  title: string;
  mobileState: "native" | "overlay" | "pc_only";
  fromParam?: string;
  availableTags: TagItem[];
  initialSummary: RatingSummary;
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

export function GamePlayer({
  gameId,
  versionId,
  versionLabel,
  title,
  mobileState,
  fromParam,
  availableTags,
  initialSummary,
}: GamePlayerProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const [sessionId] = useState(() =>
    typeof crypto !== "undefined" ? crypto.randomUUID() : ""
  );
  const [reloadNonce, setReloadNonce] = useState(0);
  const [restarts, setRestarts] = useState(0);
  const [shimReady, setShimReady] = useState(false);
  const [isActive, setIsActive] = useState(false);
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [runtimeErrors, setRuntimeErrors] = useState<string[]>([]);
  const [useOverlay, setUseOverlay] = useState(mobileState === "overlay");
  const [showSandboxInfo, setShowSandboxInfo] = useState(false);

  // Rating state
  const [recommend, setRecommend] = useState<boolean | null>(null);
  const [selectedTags, setSelectedTags] = useState<number[]>([]);
  const [submittingRating, setSubmittingRating] = useState(false);
  const [ratingMessage, setRatingMessage] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const pendingActiveSecondsRef = useRef(0);
  const expectedOrigin = getGamePlayOrigin(gameId);
  const iframeSrc = getGameIframeUrl(gameId, versionLabel, useOverlay);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (event.origin !== expectedOrigin) return;
      const data = event.data;
      if (!data || typeof data !== "object") return;

      if (data.type === "og:ready") {
        setShimReady(true);
      } else if (data.type === "og:heartbeat") {
        const visible = document.visibilityState === "visible";
        const activeNow = Boolean(data.active) && visible;
        setIsActive(activeNow);
        if (activeNow) {
          pendingActiveSecondsRef.current += 5;
          setActiveSeconds((prev) => prev + 5);
        }
      } else if (data.type === "og:error") {
        setRuntimeErrors((prev) => [
          ...prev.slice(-4),
          String(data.message || "未知运行错误"),
        ]);
      }
    }

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [expectedOrigin]);

  const flushHeartbeat = useCallback(
    async (extraRestarts = 0) => {
      const delta = pendingActiveSecondsRef.current;
      if (delta === 0 && extraRestarts === 0) return;
      pendingActiveSecondsRef.current = 0;

      try {
        const deviceId = getOrCreateDeviceId();
        const deviceClass = window.matchMedia("(pointer: coarse)").matches
          ? "mobile"
          : "desktop";
        const res = await fetch("/api/heartbeat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            deviceId,
            sessionId,
            versionId,
            deltaSeconds: delta,
            restartsDelta: extraRestarts,
            deviceClass,
            fromParam,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          if (typeof json.activeSeconds === "number") {
            setActiveSeconds((prev) => Math.max(prev, json.activeSeconds));
          }
        }
      } catch {
        // Keep local progress if network temporarily fails
      }
    },
    [fromParam, sessionId, versionId]
  );

  useEffect(() => {
    const timer = setInterval(() => {
      void flushHeartbeat(0);
    }, 10000);
    return () => clearInterval(timer);
  }, [flushHeartbeat]);

  const handleRestart = () => {
    setShimReady(false);
    setReloadNonce((n) => n + 1);
    setRestarts((r) => r + 1);
    void flushHeartbeat(1);
  };

  const handleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      void document.exitFullscreen();
    } else {
      void el.requestFullscreen();
    }
  };

  const toggleTag = (tagId: number) => {
    setSelectedTags((prev) => {
      if (prev.includes(tagId)) return prev.filter((id) => id !== tagId);
      if (prev.length >= 3) return prev;
      return [...prev, tagId];
    });
  };

  const handleSubmitRating = async () => {
    if (recommend === null) {
      setRatingMessage({ type: "err", text: "请先选择“推荐”或“不推荐”" });
      return;
    }
    setSubmittingRating(true);
    setRatingMessage(null);
    try {
      await flushHeartbeat(0);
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
        setRatingMessage({
          type: "err",
          text: json.error || "提交失败，请稍后重试",
        });
      } else {
        setRatingMessage({
          type: "ok",
          text: "已记录。可以随时回来改。",
        });
      }
    } catch {
      setRatingMessage({ type: "err", text: "网络异常，提交失败" });
    } finally {
      setSubmittingRating(false);
    }
  };

  const unlockProgress = Math.min(100, Math.round((activeSeconds / 30) * 100));
  const canRate = activeSeconds >= 30;

  const posTags = availableTags.filter((t) => t.polarity === "pos");
  const negTags = availableTags.filter((t) => t.polarity === "neg");
  const issueTags = availableTags.filter((t) => t.polarity === "issue");

  return (
    <div className="space-y-4">
      <div
        ref={containerRef}
        className="relative overflow-hidden rounded-lg border border-[var(--line-strong)] bg-[#111210]"
      >
        <div className="aspect-[16/10] w-full max-h-[72vh]">
          <iframe
            key={`${reloadNonce}-${useOverlay}`}
            ref={iframeRef}
            title={title}
            src={iframeSrc}
            sandbox="allow-scripts allow-same-origin allow-pointer-lock"
            allow="fullscreen; gamepad; autoplay"
            className="h-full w-full border-0"
          />
        </div>

        <div className="relative flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#181917] px-3.5 py-2 text-xs text-white/75">
          <div className="flex items-center gap-2">
            <span
              className={`h-2 w-2 rounded-full ${
                shimReady
                  ? isActive
                    ? "bg-[#4ade80]"
                    : "bg-sky-400"
                  : "bg-amber-400"
              }`}
            />
            <span>
              {shimReady
                ? isActive
                  ? "计时中"
                  : "已连接 · 操作后开始计时"
                : "正在连接…"}
            </span>
            <button
              type="button"
              onClick={() => setShowSandboxInfo((v) => !v)}
              aria-label="隔离域说明"
              className="inline-flex items-center rounded p-1 text-white/50 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <Info className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {mobileState === "overlay" && (
              <button
                type="button"
                onClick={() => setUseOverlay((v) => !v)}
                className={`inline-flex items-center gap-1 rounded px-2.5 py-1 transition cursor-pointer ${
                  useOverlay
                    ? "bg-white/15 text-white"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Gamepad2 className="h-3.5 w-3.5" />
                <span>虚拟键位</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRestart}
              className="inline-flex items-center gap-1 rounded px-2.5 py-1 text-white/75 hover:bg-white/10 hover:text-white transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>重新开始{restarts > 0 ? ` ${restarts}` : ""}</span>
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              className="inline-flex items-center gap-1 rounded bg-white/15 px-2.5 py-1 font-medium text-white hover:bg-white/25 transition cursor-pointer"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>全屏</span>
            </button>
          </div>

          {showSandboxInfo && (
            <div className="absolute bottom-11 left-3 z-10 max-w-sm rounded-md border border-white/15 bg-[#141413] px-3 py-2 text-[11px] text-white/80 shadow-lg">
              游戏运行在隔离域名{" "}
              <code className="font-mono-num text-white">{expectedOrigin}</code>{" "}
              下，无法读取本站数据。
            </div>
          )}
        </div>
      </div>

      {/* 30-second playtime & rating panel */}
      <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium text-[var(--fg)] font-mono-num">
                有效游玩 {Math.min(activeSeconds, 30)} / 30 秒
              </span>
              <span className="text-[var(--muted)]">
                只计算真正在操作的时长
              </span>
            </div>
            <div className="flex items-center gap-3">
              {initialSummary.totalRatings > 0 && (
                <span className="text-[var(--muted)]">
                  好评率{" "}
                  <strong className="font-mono-num text-[var(--fg)]">
                    {initialSummary.recommendRate}%
                  </strong>{" "}
                  · {initialSummary.totalRatings} 人评价
                </span>
              )}
              <span
                className={
                  canRate
                    ? "font-medium text-[var(--accent)]"
                    : "text-[var(--muted)]"
                }
              >
                {canRate ? "可以评价了" : "满 30 秒可评价"}
              </span>
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${unlockProgress}%` }}
            />
          </div>
        </div>

        {canRate && (
          <div className="space-y-3.5 border-t border-[var(--line)] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-[var(--fg)]">
                你会推荐这款作品吗？
              </span>
              <button
                type="button"
                onClick={() => setRecommend(true)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  recommend === true
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--line-strong)]"
                }`}
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>推荐</span>
              </button>
              <button
                type="button"
                onClick={() => setRecommend(false)}
                className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                  recommend === false
                    ? "border-[var(--warn)] bg-[var(--warn-soft)] text-[var(--warn)]"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--fg)] hover:border-[var(--line-strong)]"
                }`}
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                <span>不推荐</span>
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between text-[var(--muted)]">
                <span>标签（最多 3 个）</span>
                <span className="font-mono-num">{selectedTags.length} / 3</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {posTags.map((tag) => {
                  const active = selectedTags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`rounded-md border px-2.5 py-1 transition cursor-pointer ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                          : "border-[var(--line)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--accent)]"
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
                      className={`rounded-md border px-2.5 py-1 transition cursor-pointer ${
                        active
                          ? "border-[var(--warn)] bg-[var(--warn)] text-white"
                          : "border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--warn)] hover:text-[var(--fg)]"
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
                      className={`rounded-md border px-2.5 py-1 transition cursor-pointer ${
                        active
                          ? "border-[var(--fg)] bg-[var(--fg)] text-white"
                          : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--fg)]"
                      }`}
                    >
                      {tag.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                disabled={submittingRating}
                onClick={handleSubmitRating}
                className="rounded-md bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50 transition cursor-pointer"
              >
                {submittingRating ? "提交中…" : "提交评价"}
              </button>
              {ratingMessage && (
                <span
                  className={`text-xs ${
                    ratingMessage.type === "ok"
                      ? "text-[var(--accent)]"
                      : "text-[var(--danger)]"
                  }`}
                >
                  {ratingMessage.text}
                </span>
              )}
            </div>
          </div>
        )}
      </div>

      {runtimeErrors.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-[var(--danger-soft)] p-3 text-xs text-[var(--danger)]">
          <div className="font-semibold mb-1">运行时错误</div>
          <ul className="list-disc pl-4 space-y-0.5 font-mono-num">
            {runtimeErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
