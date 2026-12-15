import Link from "next/link";
import {
  Activity,
  ArrowRight,
  Code2,
  Download,
  Gamepad2,
  GitBranch,
  Layers,
  Play,
  Sparkles,
  Upload,
  Users,
  X,
} from "lucide-react";
import {
  getUserFavoriteIds,
  listLiveGames,
  listRecentActivities,
  type GameSortOption,
} from "@/server/services/gameService";
import { getCurrentUser } from "@/server/services/authService";
import { WorkCover } from "@/components/WorkCover";
import { FavoriteButton } from "@/components/FavoriteButton";

function formatRelativeTime(date: Date): string {
  const diffMs = Date.now() - date.getTime();
  const minutes = Math.floor(diffMs / 60000);
  if (minutes < 1) return "刚刚";
  if (minutes < 60) return `${minutes} 分钟前`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} 小时前`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days} 天前`;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function buildHomeUrl(params: {
  sort?: string;
  mode?: string;
  q?: string;
}): string {
  const sp = new URLSearchParams();
  if (params.sort && params.sort !== "latest") sp.set("sort", params.sort);
  if (params.mode && params.mode !== "all") sp.set("mode", params.mode);
  if (params.q) sp.set("q", params.q);
  const qs = sp.toString();
  return qs ? `/?${qs}#works` : "/#works";
}

const PILLARS = [
  {
    icon: Code2,
    title: "开源与共享",
    desc: "源代码开放，欢迎学习与再创作",
  },
  {
    icon: Layers,
    title: "持续迭代",
    desc: "版本透明，见证作品的成长",
  },
  {
    icon: Users,
    title: "社区协作",
    desc: "基于任意分支接着做，共同改进",
  },
  {
    icon: Sparkles,
    title: "发现灵感",
    desc: "在他人的作品中获得新的创意",
  },
];

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ sort?: string; mode?: string; q?: string }>;
}) {
  const { sort, mode, q } = await searchParams;
  const activeSort: GameSortOption =
    sort === "popular" || sort === "updated" ? sort : "latest";
  const activeMode =
    mode === "web" || mode === "downloadable" ? mode : "all";
  const searchQuery = q?.trim() || "";

  const [gamesList, activities, currentUser] = await Promise.all([
    listLiveGames({
      sortBy: activeSort,
      mode:
        activeMode === "web"
          ? "web_hosted"
          : activeMode === "downloadable"
          ? "downloadable"
          : undefined,
      q: searchQuery || undefined,
    }),
    listRecentActivities(6),
    getCurrentUser(),
  ]);

  const userFavIds = currentUser
    ? await getUserFavoriteIds(currentUser.id)
    : new Set<number>();

  const sortTabs = [
    { key: "latest", label: "最新发布" },
    { key: "popular", label: "热门作品" },
    { key: "updated", label: "近期更新" },
  ] as const;

  const modeFilters = [
    { key: "all", label: "全部" },
    { key: "web", label: "网页即玩" },
    { key: "downloadable", label: "下载运行" },
  ] as const;

  return (
    <div className="space-y-10 pb-10">
      {/* Full-bleed Dark Cinematic Hero + 4-Pillar Feature Strip */}
      <section className="relative left-1/2 w-screen -translate-x-1/2 -mt-6 sm:-mt-8 overflow-hidden bg-[#121324] text-white">
        {/* Right-aligned Moonlit Campfire Scene */}
        <div className="pointer-events-none absolute inset-0">
          <img
            src="/images/hero-scene.jpg"
            alt=""
            aria-hidden="true"
            className="h-full w-full object-cover object-center scale-x-[-1] opacity-80"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#121324] via-[#121324]/90 via-42% to-[#121324]/20" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#121324] via-transparent to-[#121324]/45" />
        </div>

        <div className="relative mx-auto max-w-[1360px] px-4 sm:px-6 lg:px-8 pt-12 pb-10 sm:pt-16 sm:pb-12">
          <div className="max-w-xl space-y-5">
            <h1 className="text-[32px] sm:text-[44px] font-extrabold leading-[1.18] tracking-tight text-white">
              开源游戏，
              <br />
              共同构建
              <span className="text-[#a78bfa]">更大的游乐场。</span>
            </h1>

            <p className="text-[14px] sm:text-[15px] leading-[1.8] text-slate-300 max-w-lg">
              GameCoop 是一个开放、自由、共享的开源游戏社区。
              <br className="hidden sm:inline" />
              在这里发现、试玩、下载和接着做开源作品，让创意被更多人看见。
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <a
                href="#works"
                className="inline-flex items-center gap-2 rounded-lg bg-[#6d4aff] px-5 py-2.5 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#5b38e6]"
              >
                <Gamepad2 className="h-4 w-4" />
                <span>探索作品</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </a>
              <Link
                href="/upload"
                className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/8 px-5 py-2.5 text-[13px] font-medium text-white backdrop-blur-xs transition hover:border-white/35 hover:bg-white/14"
              >
                <Upload className="h-4 w-4" />
                <span>发布作品</span>
              </Link>
            </div>
          </div>

          {/* 4-Pillar Translucent Dark Strip */}
          <div className="mt-10 sm:mt-12 grid grid-cols-1 gap-4 rounded-xl border border-white/10 bg-[#181a2e]/80 p-4 sm:grid-cols-2 lg:grid-cols-4 sm:p-5 backdrop-blur-md">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#7c5cff]/30 bg-[#6d4aff]/15 text-[#a78bfa]">
                    <Icon className="h-4.5 w-4.5" strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-white">
                      {item.title}
                    </div>
                    <div className="mt-0.5 text-[12px] text-slate-400 leading-snug">
                      {item.desc}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Light Content Zone: Works Showcase + Real Community Activity Sidebar */}
      <section
        id="works"
        className="scroll-mt-20 grid grid-cols-1 gap-7 xl:grid-cols-12 items-start"
      >
        {/* Main Works Column */}
        <div className="xl:col-span-9 space-y-5">
          {/* Header & Sort/Mode Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-[20px] font-bold tracking-tight text-[var(--fg)]">
                {searchQuery ? `搜索“${searchQuery}”` : "最新作品"}
              </h2>

              <div className="flex flex-wrap items-center gap-1.5">
                {sortTabs.map((t) => {
                  const active = activeSort === t.key;
                  return (
                    <Link
                      key={t.key}
                      href={buildHomeUrl({
                        sort: t.key,
                        mode: activeMode,
                        q: searchQuery,
                      })}
                      className={`rounded-full px-3.5 py-1 text-[12px] font-medium transition ${
                        active
                          ? "bg-[#6d4aff] text-white shadow-2xs"
                          : "border border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {t.label}
                    </Link>
                  );
                })}
              </div>

              {searchQuery && (
                <Link
                  href="/#works"
                  className="inline-flex items-center gap-1 rounded-full border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1 text-[11px] text-[var(--muted)] hover:text-[var(--fg)]"
                >
                  <X className="h-3 w-3" />
                  <span>清除搜索</span>
                </Link>
              )}
            </div>

            <div className="flex items-center gap-2 text-[12px]">
              <div className="flex items-center rounded-lg border border-[var(--line)] bg-[var(--surface)] p-0.5">
                {modeFilters.map((m) => (
                  <Link
                    key={m.key}
                    href={buildHomeUrl({
                      sort: activeSort,
                      mode: m.key,
                      q: searchQuery,
                    })}
                    className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition ${
                      activeMode === m.key
                        ? "bg-[var(--surface-2)] text-[var(--fg)]"
                        : "text-[var(--muted)] hover:text-[var(--fg)]"
                    }`}
                  >
                    {m.label}
                  </Link>
                ))}
              </div>
              <span className="font-mono-num text-[var(--muted)]">
                {gamesList.length} 个作品
              </span>
            </div>
          </div>

          {/* Works Grid */}
          {gamesList.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {gamesList.map((game) => {
                const isDownloadable = game.distributionMode === "downloadable";
                const cardTags = isDownloadable
                  ? game.platforms.slice(0, 2)
                  : [game.licenseCode];

                return (
                  <article
                    key={game.id}
                    className="group flex flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-[0_1px_2px_rgba(18,19,36,0.04)] transition hover:-translate-y-0.5 hover:border-[#6d4aff]/35 hover:shadow-[0_10px_28px_rgba(18,19,36,0.08)]"
                  >
                    <Link href={`/g/${game.id}`} className="relative block">
                      <WorkCover
                        id={game.id}
                        title={game.title}
                        cover={game.cover}
                        distributionMode={game.distributionMode}
                        licenseCode={game.licenseCode}
                      />
                      <span
                        className="absolute bottom-2.5 right-2.5 inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#121324]/75 text-white backdrop-blur-xs ring-1 ring-white/15 transition group-hover:bg-[#6d4aff]"
                        aria-hidden="true"
                      >
                        {isDownloadable ? (
                          <Download className="h-4 w-4" />
                        ) : (
                          <Play className="h-4 w-4 fill-current" />
                        )}
                      </span>
                    </Link>

                    <div className="flex flex-1 flex-col justify-between p-4">
                      <Link href={`/g/${game.id}`} className="block space-y-1.5">
                        <h3 className="text-[15px] font-bold leading-snug text-[var(--fg)] group-hover:text-[var(--accent)] transition line-clamp-1">
                          {game.title}
                        </h3>
                        <p className="line-clamp-2 text-[12px] leading-relaxed text-[var(--muted)]">
                          {game.description ||
                            "暂无介绍。可以直接开始，也可以查看源码。"}
                        </p>
                      </Link>

                      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
                        <div className="flex flex-wrap items-center gap-1 min-w-0">
                          <span className="rounded bg-[var(--bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                            {isDownloadable ? "下载运行" : "网页即玩"}
                          </span>
                          {cardTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono-num text-[10px] text-[var(--muted)] truncate max-w-[76px]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 text-[11px] text-[var(--muted)]">
                          <span
                            className="inline-flex items-center gap-1 font-mono-num"
                            title="累计下载次数"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>{game.downloadCount}</span>
                          </span>
                          <FavoriteButton
                            gameId={game.id}
                            initialCount={game.favoriteCount}
                            initialFavorited={userFavIds.has(game.id)}
                            compact
                          />
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-10 text-center space-y-3">
              <p className="text-sm text-[var(--muted)]">
                {searchQuery
                  ? `没有找到与“${searchQuery}”匹配的作品。`
                  : "当前筛选下还没有作品。"}
              </p>
              <div className="flex justify-center gap-2">
                <Link
                  href="/#works"
                  className="rounded-lg border border-[var(--line)] px-3.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-2)]"
                >
                  查看全部作品
                </Link>
                <Link
                  href="/upload"
                  className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
                >
                  发布作品
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Right Sidebar: Real Community Activities + Publish CTA */}
        <aside className="xl:col-span-3 space-y-5">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--fg)]">
              <Activity className="h-4 w-4 text-[var(--accent)]" />
              <span>社区动态</span>
            </div>

            {activities.length > 0 ? (
              <ul className="space-y-3.5">
                {activities.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-2.5 text-[12px] leading-snug"
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                        {item.kind === "derive" ? (
                          <GitBranch className="h-3 w-3" />
                        ) : (
                          <Upload className="h-3 w-3" />
                        )}
                      </span>
                      <div className="min-w-0 text-[var(--muted)]">
                        <Link
                          href={`/u/${item.authorId}`}
                          className="font-semibold text-[var(--fg)] hover:text-[var(--accent)]"
                        >
                          {item.authorNickname}
                        </Link>{" "}
                        {item.kind === "derive" ? "发布了衍生" : "发布了作品"}{" "}
                        <Link
                          href={`/g/${item.gameId}`}
                          className="font-medium text-[var(--accent)] hover:underline"
                        >
                          {item.gameTitle}
                        </Link>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono-num text-[11px] text-[var(--muted)]">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--muted)]">
                暂无动态。发布第一款作品后会在这里实时显示。
              </p>
            )}
          </div>

          <Link
            href="/upload"
            className="group flex items-center justify-between gap-3 rounded-xl border border-[#6d4aff]/20 bg-[var(--accent-soft)] p-5 transition hover:border-[#6d4aff]/50 hover:bg-[#eae3ff]"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
                <Upload className="h-4 w-4" />
              </span>
              <div>
                <div className="text-[14px] font-bold text-[var(--fg)]">
                  发布你的作品
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--muted)]">
                  分享你的创意，与更多开发者交流。
                </p>
              </div>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0 text-[var(--accent)] transition group-hover:translate-x-0.5" />
          </Link>
        </aside>
      </section>
    </div>
  );
}
