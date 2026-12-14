"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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

  // Listen for postMessage from isolated game runner origin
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

  // Flush heartbeat to /api/heartbeat every 10 seconds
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
        // Keep local progress even if network/DB temporarily fails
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
      // Flush any pending active seconds first so server count is up to date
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
          clientActiveSeconds: activeSeconds,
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
          text: json.persisted
            ? "评价已提交！感谢你的真实反馈。"
            : "评价已在本地演示模式提交（连接数据库后将永久保存）。",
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
        className="relative overflow-hidden rounded-xl border border-[var(--line)] bg-slate-950"
      >
        <div className="aspect-[16/10] w-full">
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

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <span
                className={`h-2 w-2 rounded-full ${
                  shimReady
                    ? isActive
                      ? "bg-emerald-400"
                      : "bg-sky-400"
                    : "bg-amber-400"
                }`}
              />
              {shimReady
                ? isActive
                  ? "活跃游玩中"
                  : "已连接沙箱（操作后开始计时）"
                : "正在连接独立运行域..."}
            </span>
            <span className="hidden sm:inline text-slate-500">
              隔离域：{expectedOrigin}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {mobileState === "overlay" && (
              <button
                type="button"
                onClick={() => setUseOverlay((v) => !v)}
                className="rounded border border-slate-700 px-2.5 py-1 hover:bg-slate-800 cursor-pointer"
              >
                {useOverlay ? "隐藏虚拟键位" : "显示虚拟键位"}
              </button>
            )}
            <button
              type="button"
              onClick={handleRestart}
              className="rounded border border-slate-700 px-2.5 py-1 hover:bg-slate-800 cursor-pointer"
            >
              重新开始{restarts > 0 ? ` (${restarts})` : ""}
            </button>
            <button
              type="button"
              onClick={handleFullscreen}
              className="rounded bg-[var(--accent)] px-2.5 py-1 text-white hover:opacity-90 cursor-pointer"
            >
              全屏
            </button>
          </div>
        </div>
      </div>

      {/* 30-second effective playtime & rating panel */}
      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 space-y-4">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)] mb-2">
            <span>
              有效游玩{" "}
              <strong className="text-[var(--fg)]">
                {Math.min(activeSeconds, 30)} / 30 秒
              </strong>
              {activeSeconds > 30 ? `（本次累计 ${activeSeconds} 秒）` : ""}
            </span>
            <div className="flex items-center gap-3">
              {initialSummary.totalRatings > 0 && (
                <span>
                  当前好评率{" "}
                  <strong className="text-[var(--fg)]">
                    {initialSummary.recommendRate}%
                  </strong>{" "}
                  ({initialSummary.totalRatings} 人评价)
                </span>
              )}
              <span className={canRate ? "font-medium text-[var(--ok)]" : ""}>
                {canRate ? "已解锁评价" : "玩满 30 秒后解锁评价"}
              </span>
            </div>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--line)]">
            <div
              className="h-full rounded-full bg-[var(--accent)] transition-all duration-300"
              style={{ width: `${unlockProgress}%` }}
            />
          </div>
        </div>

        {canRate && (
          <div className="space-y-3 border-t border-[var(--line)] pt-4">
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
                    : "border-[var(--line)] bg-[var(--bg)] text-[var(--fg)] hover:border-[var(--ok)]"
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
                    : "border-[var(--line)] bg-[var(--bg)] text-[var(--fg)] hover:border-amber-600"
                }`}
              >
                👎 不推荐
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="text-[var(--muted)]">
                可选标签（最多选 3 个，已选 {selectedTags.length} / 3）：
              </div>
              <div className="flex flex-wrap gap-1.5">
                {posTags.map((tag) => {
                  const active = selectedTags.includes(tag.id);
                  return (
                    <button
                      key={tag.id}
                      type="button"
                      onClick={() => toggleTag(tag.id)}
                      className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
                        active
                          ? "bg-[var(--ok)] text-white"
                          : "bg-[var(--ok-soft)] text-[var(--ok)] hover:opacity-85"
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
                      className={`rounded-full px-2.5 py-1 transition cursor-pointer ${
                        active
                          ? "bg-amber-600 text-white"
                          : "bg-amber-50 text-amber-800 hover:opacity-85"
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
                      className={`rounded-full border px-2.5 py-1 transition cursor-pointer ${
                        active
                          ? "border-slate-700 bg-slate-700 text-white"
                          : "border-[var(--line)] bg-[var(--bg)] text-[var(--muted)] hover:border-slate-400"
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
                className="rounded-lg bg-[var(--accent)] px-4 py-1.5 text-xs font-semibold text-white hover:opacity-90 disabled:opacity-50 cursor-pointer"
              >
                {submittingRating ? "提交中..." : "提交评价"}
              </button>
              {ratingMessage && (
                <span
                  className={`text-xs ${
                    ratingMessage.type === "ok"
                      ? "text-[var(--ok)]"
                      : "text-red-600"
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
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
          <div className="font-semibold mb-1">沙箱捕获到运行时错误：</div>
          <ul className="list-disc pl-4 space-y-0.5">
            {runtimeErrors.map((err, i) => (
              <li key={i}>{err}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
