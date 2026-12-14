import Link from "next/link";
import { ArrowRight, Download, Monitor, Play, Smartphone } from "lucide-react";
import { listLiveGames } from "@/server/services/gameService";
import { WorkCover } from "@/components/WorkCover";

const DEVICE_LABEL: Record<"native" | "overlay" | "pc_only", string> = {
  native: "手机可玩",
  overlay: "需虚拟键位",
  pc_only: "仅电脑",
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
    { key: "all", label: "最新", href: "/" },
    { key: "trees", label: "衍生活跃", href: "/?tab=trees" },
    { key: "web", label: "网页即玩", href: "/?tab=web" },
    { key: "downloadable", label: "下载运行", href: "/?tab=downloadable" },
    { key: "featured", label: "本周精选", href: "/?tab=featured" },
  ] as const;

  return (
    <div className="space-y-7">
      {/* Masthead */}
      <section className="border-b border-[var(--line)] pb-8">
        <h1 className="max-w-[16ch] text-[32px] font-bold leading-[1.18] tracking-tight text-[var(--fg)] sm:text-[42px]">
          开源的作品，可以接着做
        </h1>
        <p className="mt-4 max-w-[46rem] text-[15px] leading-[1.85] text-[var(--muted)]">
          网页作品打开就能玩，大型工程整包下载。源码、协议、署名全部公开，任何人都能沿着任意一条分支继续做下去。
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/upload"
            className="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[var(--accent-hover)] transition"
          >
            <span>发布作品</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <Link
            href="/about"
            className="inline-flex items-center rounded-md border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 py-2 text-[13px] font-medium text-[var(--fg)] hover:border-[var(--fg)] transition"
          >
            读社区公约
          </Link>
        </div>
      </section>

      {/* Filter Toolbar */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-1">
            {tabItems.map((t) => (
              <Link
                key={t.key}
                href={t.href}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                  activeTab === t.key
                    ? "bg-[var(--fg)] text-white"
                    : "text-[var(--muted)] hover:bg-[var(--surface-2)] hover:text-[var(--fg)]"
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
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 transition ${
                  mobileOnly
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)] font-medium"
                    : "border-[var(--line)] bg-[var(--surface)] text-[var(--muted)] hover:border-[var(--line-strong)] hover:text-[var(--fg)]"
                }`}
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>只看手机能玩</span>
              </Link>
            )}
            <span className="font-mono-num text-[var(--muted)]">
              {filtered.length} 个作品
            </span>
          </div>
        </div>

        {/* Adaptive Works Layout: horizontal spotlight for 1 item, balanced grid for 2+ */}
        {filtered.length === 1 ? (
          (() => {
            const game = filtered[0];
            const isDownloadable = game.distributionMode === "downloadable";
            return (
              <Link
                href={`/g/${game.id}`}
                className="group grid overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--surface)] transition hover:border-[var(--line-strong)] lg:grid-cols-12"
              >
                <div className="lg:col-span-7">
                  <WorkCover
                    id={game.id}
                    title={game.title}
                    cover={game.cover}
                    distributionMode={game.distributionMode}
                    licenseCode={game.licenseCode}
                    className="aspect-video h-full w-full"
                  />
                </div>
                <div className="flex flex-col justify-between p-6 lg:col-span-5">
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                        {isDownloadable ? (
                          <Download className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                        {isDownloadable ? "下载运行" : "网页即玩"}
                      </span>
                      {!isDownloadable && (
                        <span className="inline-flex items-center gap-1 text-xs text-[var(--muted)]">
                          {game.mobileState === "pc_only" ? (
                            <Monitor className="h-3.5 w-3.5" />
                          ) : (
                            <Smartphone className="h-3.5 w-3.5" />
                          )}
                          {DEVICE_LABEL[game.mobileState]}
                        </span>
                      )}
                    </div>

                    <h2 className="text-xl font-bold tracking-tight text-[var(--fg)] group-hover:text-[var(--accent)] transition">
                      {game.title}
                    </h2>

                    <p className="text-sm text-[var(--muted)] leading-relaxed">
                      {game.description || "暂无介绍。可以直接开始，也可以看源码。"}
                    </p>

                    {isDownloadable && game.platforms.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {game.platforms.map((p) => (
                          <span
                            key={p}
                            className="rounded border border-[var(--line)] bg-[var(--bg)] px-2 py-0.5 text-[11px] text-[var(--muted)]"
                          >
                            {p}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-[var(--line)] pt-4 text-xs text-[var(--muted)]">
                    <div>
                      <span className="font-medium text-[var(--fg)]">
                        {game.authorNickname}
                      </span>
                      <span className="mx-1.5 text-[var(--line-strong)]">·</span>
                      <span className="font-mono-num">{game.licenseCode}</span>
                      {game.derivativeCount > 0 && (
                        <>
                          <span className="mx-1.5 text-[var(--line-strong)]">
                            ·
                          </span>
                          <span className="font-mono-num">
                            衍生 {game.derivativeCount}
                          </span>
                        </>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 font-medium text-[var(--accent)]">
                      <span>进入作品</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </Link>
            );
          })()
        ) : filtered.length > 1 ? (
          <div
            className={`grid gap-5 grid-cols-1 sm:grid-cols-2 ${
              filtered.length === 2
                ? "lg:grid-cols-2"
                : "lg:grid-cols-3 2xl:grid-cols-4"
            }`}
          >
            {filtered.map((game) => {
              const isDownloadable = game.distributionMode === "downloadable";
              return (
                <Link
                  key={game.id}
                  href={`/g/${game.id}`}
                  className="group flex flex-col overflow-hidden rounded-lg border border-[var(--line)] bg-[var(--surface)] transition hover:border-[var(--line-strong)]"
                >
                  <WorkCover
                    id={game.id}
                    title={game.title}
                    cover={game.cover}
                    distributionMode={game.distributionMode}
                    licenseCode={game.licenseCode}
                  />

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h2 className="font-semibold text-[15px] leading-snug text-[var(--fg)] group-hover:text-[var(--accent)] transition line-clamp-1">
                          {game.title}
                        </h2>
                        <span className="shrink-0 inline-flex items-center gap-1 rounded border border-[var(--line)] bg-[var(--bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                          {isDownloadable ? (
                            <Download className="h-3 w-3" />
                          ) : (
                            <Play className="h-3 w-3" />
                          )}
                          {isDownloadable ? "下载运行" : "网页即玩"}
                        </span>
                      </div>

                      <p className="line-clamp-2 text-xs text-[var(--muted)] leading-relaxed">
                        {game.description ||
                          "暂无介绍。可以直接开始，也可以看源码。"}
                      </p>

                      {isDownloadable && game.platforms.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {game.platforms.slice(0, 3).map((p) => (
                            <span
                              key={p}
                              className="rounded border border-[var(--line)] bg-[var(--bg)] px-1.5 py-0.5 text-[10px] text-[var(--muted)]"
                            >
                              {p}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--line)] pt-2.5 text-[11px] text-[var(--muted)]">
                      <div className="truncate">
                        <span className="text-[var(--fg)] font-medium">
                          {game.authorNickname}
                        </span>
                        <span className="mx-1.5 text-[var(--line-strong)]">·</span>
                        <span className="font-mono-num">{game.licenseCode}</span>
                        {game.derivativeCount > 0 && (
                          <>
                            <span className="mx-1.5 text-[var(--line-strong)]">
                              ·
                            </span>
                            <span className="font-mono-num">
                              衍生 {game.derivativeCount}
                            </span>
                          </>
                        )}
                      </div>
                      {!isDownloadable && (
                        <span className="inline-flex items-center gap-1 shrink-0 text-[10px] text-[var(--muted)]">
                          {game.mobileState === "pc_only" ? (
                            <Monitor className="h-3 w-3" />
                          ) : (
                            <Smartphone className="h-3 w-3" />
                          )}
                          {DEVICE_LABEL[game.mobileState]}
                        </span>
                      )}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : null}

        {filtered.length === 0 && (
          <div className="rounded-lg border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-10 text-center space-y-3">
            <p className="text-sm text-[var(--muted)]">
              这个筛选下还没有作品。换个条件看看，或者发布第一款。
            </p>
            <div className="flex justify-center gap-2">
              <Link
                href="/"
                className="rounded-md border border-[var(--line)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-2)]"
              >
                查看全部作品
              </Link>
              <Link
                href="/upload"
                className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
              >
                发布作品
              </Link>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
