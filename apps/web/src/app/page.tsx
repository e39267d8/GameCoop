import Link from "next/link";
import { listLiveGames } from "@/server/services/gameService";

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
  const activeTab =
    tab === "featured" || tab === "web" || tab === "downloadable" ? tab : "all";
  const mobileOnly = mobile === "1";

  const filtered = await listLiveGames({
    featuredOnly: activeTab === "featured",
    mode:
      activeTab === "web"
        ? "web_hosted"
        : activeTab === "downloadable"
        ? "downloadable"
        : undefined,
    mobileOnly,
  });

  const tabItems = [
    { key: "all", label: "全部最新", href: "/" },
    { key: "web", label: "网页即玩", href: "/?tab=web" },
    { key: "downloadable", label: "本地下载", href: "/?tab=downloadable" },
    { key: "featured", label: "本周精选", href: "/?tab=featured" },
  ] as const;

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--accent)] font-semibold mb-2">
          <span>发现好作品</span>
          <span>→</span>
          <span>看源码</span>
          <span>→</span>
          <span>接着做</span>
          <span>→</span>
          <span>用自己的 AI 改</span>
          <span>→</span>
          <span>长出衍生树</span>
        </div>
        <h1 className="text-2xl font-bold tracking-tight">
          开源游戏与可衍生作品社区
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--muted)] leading-relaxed">
          支持网页即玩小游戏，也支持大型 3D 场景与本地工程一键下载。每款作品源码全部公开，点“接着做”即可用你的
          AI 工具继续创作，署名与衍生树永远跟着作品走。
        </p>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {tabItems.map((t) => (
              <Link
                key={t.key}
                href={t.href}
                className={`rounded-lg px-3 py-1.5 font-medium transition ${
                  activeTab === t.key
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"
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
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)]"
                }`}
              >
                {mobileOnly ? "✓ 仅看手机可玩" : "仅看手机可玩"}
              </Link>
            )}
            <span className="text-[var(--muted)]">共 {filtered.length} 款</span>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((game) => {
            const isDownloadable = game.distributionMode === "downloadable";
            const badge = isDownloadable
              ? {
                  label: "本地下载",
                  className: "bg-indigo-100 text-indigo-800",
                }
              : MOBILE_BADGE[game.mobileState];

            return (
              <Link
                key={game.id}
                href={`/g/${game.id}`}
                className="group flex flex-col justify-between rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-[var(--accent)]"
              >
                <div>
                  <div
                    className={`mb-3 flex h-32 items-center justify-center rounded-lg text-3xl font-bold ${
                      isDownloadable
                        ? "bg-gradient-to-br from-slate-800 to-slate-700 text-indigo-300"
                        : "bg-gradient-to-br from-indigo-50 to-slate-100 text-[var(--accent)]"
                    }`}
                  >
                    {game.title.slice(0, 2)}
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-base group-hover:text-[var(--accent)]">
                      《{game.title}》
                    </h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-medium shrink-0 ${badge.className}`}
                    >
                      {badge.label}
                    </span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-[var(--muted)] leading-relaxed">
                    {game.description}
                  </p>
                  {isDownloadable && game.platforms.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {game.platforms.slice(0, 3).map((p) => (
                        <span
                          key={p}
                          className="rounded bg-[var(--bg)] border border-[var(--line)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]"
                        >
                          {p}
                        </span>
                      ))}
                    </div>
                  )}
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
