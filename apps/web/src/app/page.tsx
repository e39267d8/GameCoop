import Link from "next/link";
import { listLiveGames } from "@/lib/games";

const MOBILE_BADGE: Record<
  "native" | "overlay" | "pc_only",
  { label: string; className: string }
> = {
  native: {
    label: "手机可玩",
    className: "bg-[var(--ok-soft)] text-[var(--ok)]",
  },
  overlay: {
    label: "虚拟键位可玩",
    className: "bg-[var(--accent-soft)] text-[var(--accent)]",
  },
  pc_only: {
    label: "仅电脑",
    className: "bg-slate-100 text-slate-600",
  },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; mobile?: string }>;
}) {
  const { tab, mobile } = await searchParams;
  const activeTab = tab === "featured" ? "featured" : "all";
  const mobileOnly = mobile === "1";

  const { items, usingFallback } = await listLiveGames();
  const filtered = items.filter((g) => {
    if (activeTab === "featured" && !g.isFeatured) return false;
    if (mobileOnly && g.mobileState === "pc_only") return false;
    return true;
  });

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--accent)] font-semibold mb-2">
          <span>玩到好游戏</span>
          <span>→</span>
          <span>看源码</span>
          <span>→</span>
          <span>接着做</span>
          <span>→</span>
          <span>用自己的 AI 改</span>
          <span>→</span>
          <span>发布衍生作品</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          开源网页游戏社区
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--muted)] leading-relaxed">
          浏览器里直接开玩，每款作品源码全部公开。看到喜欢的，点“接着做”复制提示词丢给你的
          AI 工具，改成新版本再发回社区，署名永远跟着作品走。
        </p>
        {usingFallback && (
          <p className="mt-3 inline-block rounded-md bg-amber-50 px-3 py-1.5 text-xs text-amber-800 border border-amber-200">
            当前处于本地无数据库演示模式（PostgreSQL 未连接，已加载内置示例作品 #1）。运行{" "}
            <code>docker compose up -d</code> 后即可接入完整数据库。
          </p>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm">
            <Link
              href={mobileOnly ? "/?mobile=1" : "/"}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                activeTab === "all"
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              全部最新
            </Link>
            <Link
              href={mobileOnly ? "/?tab=featured&mobile=1" : "/?tab=featured"}
              className={`rounded-lg px-3 py-1.5 font-medium transition ${
                activeTab === "featured"
                  ? "bg-[var(--accent)] text-white"
                  : "border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              本周精选
            </Link>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href={
                mobileOnly
                  ? activeTab === "featured"
                    ? "/?tab=featured"
                    : "/"
                  : activeTab === "featured"
                  ? "/?tab=featured&mobile=1"
                  : "/?mobile=1"
              }
              className={`rounded-full border px-3 py-1 transition ${
                mobileOnly
                  ? "border-[var(--ok)] bg-[var(--ok-soft)] text-[var(--ok)] font-medium"
                  : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]"
              }`}
            >
              {mobileOnly ? "✓ 仅看手机可玩" : "仅看手机可玩"}
            </Link>
            <span className="text-[var(--muted)]">
              共 {filtered.length} 款
            </span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((game) => {
            const badge = MOBILE_BADGE[game.mobileState];
            return (
              <Link
                key={game.id}
                href={`/g/${game.id}`}
                className="group flex flex-col justify-between rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]"
              >
                <div>
                  <div className="mb-3 flex h-32 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-50 to-slate-100 text-3xl font-bold text-[var(--accent)]">
                    {game.title.slice(0, 2)}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-base group-hover:text-[var(--accent)]">
                      《{game.title}》
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-[var(--muted)] leading-relaxed">
                    {game.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">
                  <span>by {game.authorNickname}</span>
                  <span>
                    {game.licenseCode} · #{game.id}
                  </span>
                </div>
              </Link>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
            当前筛选条件下暂无作品。
          </div>
        )}
      </section>
    </div>
  );
}
