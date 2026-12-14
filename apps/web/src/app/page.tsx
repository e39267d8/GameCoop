import Link from "next/link";
import { listLiveGames } from "@/server/services/gameService";
import { WorkCover } from "@/components/WorkCover";

const MOBILE_BADGE: Record<
  "native" | "overlay" | "pc_only",
  { label: string; className: string }
> = {
  native: {
    label: "手机可玩",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  overlay: {
    label: "虚拟键位",
    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
  pc_only: {
    label: "仅电脑",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; mobile?: string }>;
}) {
  const { tab, mobile } = await searchParams;
  const activeTab =
    tab === "featured" ||
    tab === "web" ||
    tab === "downloadable" ||
    tab === "trees"
      ? tab
      : "all";
  const mobileOnly = mobile === "1";

  const filtered = await listLiveGames({
    featuredOnly: activeTab === "featured",
    mode:
      activeTab === "web"
        ? "web_hosted"
        : activeTab === "downloadable"
        ? "downloadable"
        : undefined,
    sortBy: activeTab === "trees" ? "most_derived" : "latest",
    mobileOnly,
  });

  const tabItems = [
    { key: "all", label: "全部最新", href: "/" },
    { key: "trees", label: "🌿 活跃衍生树", href: "/?tab=trees" },
    { key: "web", label: "网页即玩", href: "/?tab=web" },
    { key: "downloadable", label: "本地下载", href: "/?tab=downloadable" },
    { key: "featured", label: "本周精选", href: "/?tab=featured" },
  ] as const;

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-7 sm:p-9 text-white shadow-sm">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-indigo-500/20 blur-3xl" />
        <div className="relative max-w-2xl space-y-3">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-200">
            <span>发现好作品</span>
            <span className="opacity-50">→</span>
            <span>看源码</span>
            <span className="opacity-50">→</span>
            <span>接着做</span>
            <span className="opacity-50">→</span>
            <span>长出衍生树</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            让每一款开源游戏与 3D 作品，都能被社区接着做
          </h1>
          <p className="text-sm text-slate-300 leading-relaxed">
            无论是浏览器秒开的 HTML5 / WebGL 小游戏，还是需要下载到本地运行的
            Blender / Python / Godot 精品工程——源码全部公开，署名与衍生树永远跟着作品走。
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              href="/upload"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 transition shadow-sm"
            >
              发布你的开源作品
            </Link>
            <Link
              href="/about"
              className="rounded-xl border border-slate-700 bg-slate-900/70 px-4 py-2 text-xs font-medium text-slate-200 hover:border-slate-500 transition"
            >
              阅读社区五条公约
            </Link>
          </div>
        </div>
      </section>

      {/* Filter Bar + Cards Grid */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {tabItems.map((t) => (
              <Link
                key={t.key}
                href={t.href}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeTab === t.key
                    ? "bg-slate-900 text-white shadow-xs"
                    : "border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-slate-300 hover:text-[var(--fg)]"
                }`}
              >
                {t.label}
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-3 text-xs">
            {activeTab !== "downloadable" && (
              <Link
                href={
                  mobileOnly
                    ? activeTab === "all"
                      ? "/"
                      : `/?tab=${activeTab}`
                    : activeTab === "all"
                    ? "/?mobile=1"
                    : `/?tab=${activeTab}&mobile=1`
                }
                className={`rounded-full border px-3 py-1 transition ${
                  mobileOnly
                    ? "border-[var(--ok)] bg-[var(--ok-soft)] text-[var(--ok)] font-medium"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-slate-300"
                }`}
              >
                {mobileOnly ? "✓ 仅看手机可玩" : "仅看手机可玩"}
              </Link>
            )}
            <span className="text-[var(--muted)]">共 {filtered.length} 款</span>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((game) => {
            const isDownloadable = game.distributionMode === "downloadable";
            const badge = isDownloadable
              ? {
                  label: "本地下载",
                  className: "bg-indigo-50 text-indigo-700 border-indigo-200",
                }
              : MOBILE_BADGE[game.mobileState];

            return (
              <Link
                key={game.id}
                href={`/g/${game.id}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-400 hover:shadow-md"
              >
                <WorkCover
                  id={game.id}
                  title={game.title}
                  cover={game.cover}
                  distributionMode={game.distributionMode}
                  licenseCode={game.licenseCode}
                />

                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-bold text-base text-[var(--fg)] group-hover:text-[var(--accent)] transition line-clamp-1">
                        {game.title}
                      </h3>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium shrink-0 ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    <p className="mt-1.5 line-clamp-2 text-xs text-[var(--muted)] leading-relaxed">
                      {game.description || "开源可衍生作品，欢迎查看源码并接着做。"}
                    </p>

                    {isDownloadable && game.platforms.length > 0 && (
                      <div className="mt-2.5 flex flex-wrap gap-1">
                        {game.platforms.slice(0, 3).map((p) => (
                          <span
                            key={p}
                            className="rounded-md bg-[var(--bg)] border border-[var(--line)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)]"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--line)] pt-3 text-xs text-[var(--muted)]">
                    <span className="truncate">by {game.authorNickname}</span>
                    <div className="flex items-center gap-2 shrink-0">
                      {game.derivativeCount > 0 && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                          🌿 {game.derivativeCount} 衍生
                        </span>
                      )}
                      <span className="font-mono text-[11px]">
                        {game.licenseCode} · #{game.id}
                      </span>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>

        {filtered.length === 0 && (
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-10 text-center text-sm text-[var(--muted)]">
            当前筛选条件下暂无作品。
          </div>
        )}
      </section>
    </div>
  );
}
