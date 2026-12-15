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
  Rocket,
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
    boxed: true,
    title: "开源与共享",
    desc: "源代码开放，欢迎学习与再创作",
  },
  {
    icon: Layers,
    boxed: false,
    title: "持续迭代",
    desc: "版本透明，见证作品的成长",
  },
  {
    icon: Users,
    boxed: false,
    title: "社区协作",
    desc: "基于任意分支接着做，共同改进",
  },
  {
    icon: Rocket,
    boxed: false,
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
    { key: "web", label: "网页试玩" },
    { key: "downloadable", label: "下载运行" },
  ] as const;

  return (
    <div className="space-y-9 pb-12">
      {/* Full-bleed Dark Hero + 4-Pillar Strip */}
      <section className="relative left-1/2 w-screen -translate-x-1/2 -mt-6 sm:-mt-8 overflow-hidden bg-[#131426] text-white">
        {/* Exact User-Provided Pixel Art Bonfire Scene — Uncropped, Proportional, Right-Anchored */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {/* Desktop: right:0 top:0, width min(64vw, 1320px), auto height (original 1024x326 ratio) */}
          <div className="hidden md:block absolute top-0 right-0 w-[min(64vw,1320px)]">
            <img
              src="/images/hero-scene.jpg"
              alt=""
              aria-hidden="true"
              className="block w-full h-auto object-contain select-none"
            />
            {/* Gentle left-edge seam blend & thin bottom seam so the cyan river shines clearly */}
            <div className="absolute inset-y-0 left-0 w-36 bg-gradient-to-r from-[#131426] via-[#131426]/65 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 h-6 bg-gradient-to-t from-[#131426] to-transparent" />
          </div>

          {/* Mobile background adaptation */}
          <div className="block md:hidden absolute inset-0">
            <img
              src="/images/hero-scene.jpg"
              alt=""
              aria-hidden="true"
              className="h-full w-full object-cover object-[35%_center]"
            />
            <div className="absolute inset-0 bg-[#131426]/70" />
            <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#131426] to-transparent" />
          </div>
        </div>

        <div className="gc-container relative pt-12 pb-10 sm:pt-16 sm:pb-12">
          <div className="max-w-lg space-y-5">
            <h1 className="text-[34px] sm:text-[46px] font-extrabold leading-[1.16] tracking-tight text-white">
              开源游戏，
              <br />
              共同构建
              <span className="text-[#a78bfa]">更大的游乐场。</span>
            </h1>

            <p className="text-[14px] sm:text-[15px] leading-[1.8] text-slate-200/90">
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
                className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-[#131426]/65 px-5 py-2.5 text-[13px] font-medium text-white backdrop-blur-xs transition hover:border-white/45 hover:bg-white/12"
              >
                <Upload className="h-4 w-4" />
                <span>发布作品</span>
              </Link>
            </div>
          </div>

          {/* 4-Pillar Translucent Feature Strip */}
          <div className="mt-12 sm:mt-14 grid grid-cols-1 rounded-xl border border-white/[0.12] bg-white/[0.075] backdrop-blur-md sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-white/[0.08]">
            {PILLARS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex items-center gap-4 px-6 py-5"
                >
                  {item.boxed ? (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[#a78bfa]/30 bg-[#7c5cff]/25 text-[#c4b5fd]">
                      <Icon className="h-5 w-5" strokeWidth={1.9} />
                    </div>
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center text-[#b7a6ff]">
                      <Icon className="h-7 w-7" strokeWidth={1.7} />
                    </div>
                  )}
                  <div className="min-w-0 space-y-1">
                    <div className="text-[15px] font-semibold text-white leading-snug">
                      {item.title}
                    </div>
                    <div className="text-[13px] text-slate-300/95 leading-snug">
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
          {/* Toolbar: Distinct Sort Group (Left) vs Run-Mode Filter Group (Right) */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--line)] pb-4">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-[20px] font-bold tracking-tight text-[var(--fg)]">
                {searchQuery ? `搜索“${searchQuery}”` : "最新作品"}
              </h2>

              <div
                className="flex flex-wrap items-center gap-1.5"
                role="group"
                aria-label="排序方式"
              >
                <span className="hidden sm:inline text-[11px] font-medium text-[var(--muted)] mr-0.5">
                  排序
                </span>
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
                          ? "bg-[#6d4aff] text-white"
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

            <div className="flex flex-wrap items-center gap-3 text-[12px]">
              <div
                className="flex items-center gap-1.5"
                role="group"
                aria-label="运行方式"
              >
                <span className="text-[11px] font-medium text-[var(--muted)]">
                  运行方式
                </span>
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
                          ? "bg-[var(--fg)] text-white"
                          : "text-[var(--muted)] hover:text-[var(--fg)]"
                      }`}
                    >
                      {m.label}
                    </Link>
                  ))}
                </div>
              </div>
              <span className="font-mono-num text-[var(--muted)]">
                {gamesList.length} 个作品
              </span>
            </div>
          </div>

          {/* Adaptive Works Layout: 1 = Compact Balanced Spotlight, 2 = 2-col, 3+ = 3-col */}
          {gamesList.length === 1 ? (
            (() => {
              const game = gamesList[0];
              const isDownloadable = game.distributionMode === "downloadable";
              const cardTags = isDownloadable
                ? game.platforms.slice(0, 3)
                : [game.licenseCode];

              return (
                <article className="group grid grid-cols-1 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-[0_1px_3px_rgba(18,19,36,0.05)] transition hover:border-[#6d4aff]/35 hover:shadow-[0_10px_28px_rgba(18,19,36,0.08)] lg:grid-cols-12">
                  <Link
                    href={`/g/${game.id}`}
                    className="relative block lg:col-span-6 bg-[#171821]"
                  >
                    <WorkCover
                      id={game.id}
                      title={game.title}
                      cover={game.cover}
                      distributionMode={game.distributionMode}
                      licenseCode={game.licenseCode}
                      className="aspect-video h-full w-full"
                    />
                    <span
                      className="absolute bottom-3 right-3 inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#121324]/80 text-white backdrop-blur-xs ring-1 ring-white/15 transition group-hover:bg-[#6d4aff]"
                      aria-hidden="true"
                    >
                      {isDownloadable ? (
                        <Download className="h-4 w-4" />
                      ) : (
                        <Play className="h-4 w-4 fill-current" />
                      )}
                    </span>
                  </Link>

                  <div className="flex flex-col justify-between p-6 lg:col-span-6">
                    <div className="space-y-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[11px] font-semibold text-[var(--accent)]">
                            {isDownloadable ? "下载运行" : "网页试玩"}
                          </span>
                          {cardTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 font-mono-num text-[11px] text-[var(--muted)]"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                        <span className="font-mono-num text-[11px] text-[var(--muted)]">
                          {game.versionLabel}
                        </span>
                      </div>

                      <Link href={`/g/${game.id}`} className="block space-y-2">
                        <h3 className="text-[22px] font-bold leading-snug tracking-tight text-[var(--fg)] group-hover:text-[var(--accent)] transition">
                          {game.title}
                        </h3>
                        <p className="text-[13.5px] leading-[1.75] text-[var(--muted)]">
                          {game.description ||
                            "暂无介绍。可以直接开始，也可以查看源码。"}
                        </p>
                      </Link>

                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-[var(--muted)]">
                        <span>
                          作者{" "}
                          <Link
                            href={`/u/${game.authorId}`}
                            className="font-semibold text-[var(--fg)] hover:text-[var(--accent)]"
                          >
                            {game.authorNickname}
                          </Link>
                        </span>
                        {game.derivativeCount > 0 && (
                          <>
                            <span className="text-[var(--line-strong)]">·</span>
                            <span className="font-mono-num">
                              衍生 {game.derivativeCount}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] pt-4">
                      <div className="flex items-center gap-3.5 text-[12px] text-[var(--muted)]">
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

                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/g/${game.id}/source`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3.5 py-2 text-[12px] font-medium text-[var(--fg)] transition hover:border-[var(--line-strong)] hover:bg-[var(--bg)]"
                        >
                          <Code2 className="h-3.5 w-3.5 text-[var(--muted)]" />
                          <span>读源码</span>
                        </Link>
                        <Link
                          href={`/g/${game.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#6d4aff] px-4 py-2 text-[12px] font-semibold text-white transition hover:bg-[#5b38e6]"
                        >
                          <span>{isDownloadable ? "查看与下载" : "开始试玩"}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })()
          ) : gamesList.length > 1 ? (
            <div
              className={`grid grid-cols-1 gap-5 sm:grid-cols-2 ${
                gamesList.length >= 3 ? "lg:grid-cols-3" : ""
              }`}
            >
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
                            {isDownloadable ? "下载运行" : "网页试玩"}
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

        {/* Right Sidebar: Honest Community Activity + Publish CTA */}
        <aside className="xl:col-span-3 space-y-5">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
            <div className="flex items-center gap-2 text-[14px] font-bold text-[var(--fg)]">
              <Activity className="h-4 w-4 text-[var(--accent)]" />
              <span>社区动态</span>
            </div>

            {activities.length > 0 ? (
              <ul className="divide-y divide-[var(--line)]">
                {activities.map((item) => (
                  <li
                    key={item.id}
                    className="py-3 first:pt-0 last:pb-0 space-y-1 text-[12px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent)]">
                          {item.kind === "derive" ? (
                            <GitBranch className="h-3 w-3" />
                          ) : (
                            <Upload className="h-3 w-3" />
                          )}
                        </span>
                        <Link
                          href={`/u/${item.authorId}`}
                          className="font-semibold text-[var(--fg)] hover:text-[var(--accent)] truncate"
                        >
                          {item.authorNickname}
                        </Link>
                      </div>
                      <span className="shrink-0 font-mono-num text-[11px] text-[var(--muted)]">
                        {formatRelativeTime(item.createdAt)}
                      </span>
                    </div>
                    <div className="pl-7 text-[var(--muted)] leading-snug">
                      {item.kind === "derive" ? "发布了衍生 " : "发布了新作品 "}
                      <Link
                        href={`/g/${item.gameId}`}
                        className="font-medium text-[var(--accent)] hover:underline"
                      >
                        《{item.gameTitle}》
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-[var(--muted)] leading-relaxed">
                暂无动态。发布第一款作品后会在这里显示。
              </p>
            )}
          </div>

          <Link
            href="/upload"
            className="group flex items-center justify-between gap-3 rounded-xl border border-[#6d4aff]/20 bg-[var(--accent-soft)] p-5 transition hover:border-[#6d4aff]/50 hover:bg-[#eae3ff]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-white">
                <Upload className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <div className="text-[14px] font-bold text-[var(--fg)]">
                  发布你的作品
                </div>
                <p className="mt-0.5 text-[12px] text-[var(--muted)] truncate">
                  分享你的作品，与社区一起迭代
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
