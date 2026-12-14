import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Code2,
  Download,
  ExternalLink,
  GitBranch,
} from "lucide-react";
import {
  getDerivativeTree,
  getGameById,
  getInlineSourceInfo,
} from "@/server/services/gameService";
import {
  getVersionRatingSummary,
  listActiveTags,
} from "@/server/services/ratingService";
import { GamePlayer } from "@/components/GamePlayer";
import { DownloadWorkCard } from "@/components/DownloadWorkCard";
import { ContinueModal } from "@/components/ContinueModal";
import { DerivativeTreeView } from "@/components/DerivativeTreeView";
import { CopyLinkButton } from "@/components/CopyLinkButton";

export default async function GamePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { id } = await params;
  const { from } = await searchParams;
  const numericId = Number(id);
  if (!Number.isInteger(numericId) || numericId <= 0) {
    notFound();
  }

  const game = await getGameById(numericId);
  if (!game) {
    notFound();
  }

  const [availableTags, ratingSummary, treeInfo, inlineInfo] =
    await Promise.all([
      listActiveTags(),
      getVersionRatingSummary(game.currentVersionId),
      getDerivativeTree(game.id),
      getInlineSourceInfo(game.id, game.versionLabel),
    ]);

  const branchCount = Math.max(treeInfo.totalNodes - 1, 0);
  const showSeparateAssetLicense =
    game.licenseAssets && game.licenseAssets !== game.licenseCode;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-[var(--line)] pb-4">
        <div className="space-y-1.5">
          <Link
            href="/"
            className="inline-flex items-center gap-1 text-xs text-[var(--muted)] hover:text-[var(--fg)] transition"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>探索作品</span>
          </Link>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--fg)]">
            {game.title}
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--muted)]">
            <Link
              href={`/u/${game.authorId}`}
              className="font-medium text-[var(--fg)] hover:text-[var(--accent)] underline-offset-4 hover:underline"
            >
              {game.authorNickname}
            </Link>
            <span className="text-[var(--line-strong)]">·</span>
            <span className="font-mono-num">{game.licenseCode}</span>
            {showSeparateAssetLicense && (
              <>
                <span className="text-[var(--line-strong)]">·</span>
                <span className="font-mono-num">素材 {game.licenseAssets}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <CopyLinkButton gameId={game.id} />
        </div>
      </div>

      {/* Derivative Lineage Banner */}
      {treeInfo.parentNode && (
        <div className="flex items-start gap-2.5 rounded-lg border border-[var(--accent)]/25 bg-[var(--accent-soft)] px-4 py-3 text-xs text-[var(--fg)]">
          <GitBranch className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
          <div className="space-y-1">
            <div>
              衍生自{" "}
              <Link
                href={`/g/${treeInfo.parentNode.id}`}
                className="font-semibold text-[var(--accent)] underline-offset-4 hover:underline"
              >
                《{treeInfo.parentNode.title}》
              </Link>
              （
              <Link
                href={`/u/${treeInfo.parentNode.authorId}`}
                className="hover:underline"
              >
                {treeInfo.parentNode.authorNickname}
              </Link>
              ）
            </div>
            {game.changeSummary && (
              <div className="text-[var(--muted)]">
                本次改动：<span className="text-[var(--fg)]">{game.changeSummary}</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Primary Stage: Web Player or Download Run Panel */}
      {game.distributionMode === "downloadable" ? (
        <DownloadWorkCard
          gameId={game.id}
          versionId={game.currentVersionId}
          versionLabel={game.versionLabel}
          title={game.title}
          cover={game.cover}
          platforms={game.platforms}
          runInstructions={game.runInstructions}
          repoUrl={game.repoUrl}
          sizeBytes={game.sizeBytes}
          fileCount={game.fileCount}
          availableTags={availableTags}
          initialSummary={ratingSummary}
        />
      ) : (
        <GamePlayer
          gameId={game.id}
          versionId={game.currentVersionId}
          versionLabel={game.versionLabel}
          title={game.title}
          mobileState={game.mobileState}
          fromParam={from}
          availableTags={availableTags}
          initialSummary={ratingSummary}
        />
      )}

      {/* Unified Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <ContinueModal
            gameId={game.id}
            title={game.title}
            authorNickname={game.authorNickname}
            licenseCode={game.licenseCode}
            distributionMode={game.distributionMode}
            isSingleSmallFile={inlineInfo.isSingleSmallFile}
            totalBytes={inlineInfo.totalBytes}
            fileCount={inlineInfo.fileCount}
            inlineCode={inlineInfo.inlineCode}
          />
          <Link
            href={`/g/${game.id}/source`}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-2)] transition"
          >
            <Code2 className="h-3.5 w-3.5 text-[var(--muted)]" />
            <span>读源码</span>
          </Link>
          <a
            href={`/api/games/${game.id}/download`}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-2)] transition"
          >
            <Download className="h-3.5 w-3.5 text-[var(--muted)]" />
            <span>下载</span>
          </a>
          <Link
            href={`/g/${game.id}/tree`}
            className="inline-flex items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-2)] transition"
          >
            <GitBranch className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>衍生树</span>
            <span className="font-mono-num text-[var(--muted)]">
              {branchCount}
            </span>
          </Link>
          {game.repoUrl && game.distributionMode === "web_hosted" && (
            <a
              href={game.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--line-strong)] hover:bg-[var(--surface-2)] transition"
            >
              <span>仓库</span>
              <ExternalLink className="h-3 w-3 text-[var(--muted)]" />
            </a>
          )}
        </div>

        <div className="font-mono-num text-xs text-[var(--muted)]">
          {game.licenseCode} · 已被接着做 {treeInfo.directChildrenCount} 次
        </div>
      </div>

      {/* 2-Column Content Area: About + Embedded Derivative Tree */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        <section className="lg:col-span-5 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 space-y-5">
          <div className="space-y-2">
            <h2 className="text-sm font-semibold text-[var(--fg)]">
              关于这个作品
            </h2>
            <p className="text-sm text-[var(--muted)] leading-relaxed whitespace-pre-line">
              {game.description || "暂无介绍。可以直接开始，也可以看源码。"}
            </p>
          </div>

          {ratingSummary.topTags.length > 0 && (
            <div className="space-y-2.5 border-t border-[var(--line)] pt-4">
              <h3 className="text-xs font-semibold text-[var(--fg)]">
                玩家印象
              </h3>
              <div className="flex flex-wrap gap-2">
                {ratingSummary.topTags.map((tag) => (
                  <div
                    key={tag.id}
                    className="inline-flex items-center gap-2 rounded-md border border-[var(--line)] bg-[var(--bg)] px-2.5 py-1 text-xs"
                  >
                    <span className="text-[var(--fg)]">{tag.name}</span>
                    <span className="font-mono-num text-[11px] text-[var(--muted)]">
                      {tag.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="lg:col-span-7">
          <DerivativeTreeView
            root={treeInfo.root}
            currentGameId={game.id}
            currentTitle={game.title}
            totalNodes={treeInfo.totalNodes}
            compact
          />
        </div>
      </div>
    </div>
  );
}
