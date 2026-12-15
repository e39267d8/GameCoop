import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Code2, Download, ExternalLink, GitBranch, Pencil } from "lucide-react";
import {
  getDerivativeTree,
  getGameById,
  getInlineSourceInfo,
  getUserFavoriteIds,
} from "@/server/services/gameService";
import {
  getVersionRatingSummary,
  listActiveTags,
} from "@/server/services/ratingService";
import { getCurrentUser } from "@/server/services/authService";
import { canEditGame } from "@/server/services/gameEditService";
import { GamePlayer } from "@/components/GamePlayer";
import { DownloadWorkCard } from "@/components/DownloadWorkCard";
import { ContinueModal } from "@/components/ContinueModal";
import { DerivativeTreeView } from "@/components/DerivativeTreeView";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { FavoriteButton } from "@/components/FavoriteButton";

const GHOST_LINK =
  "inline-flex items-center gap-1.5 px-1 py-1 text-[13px] font-medium text-[var(--muted)] transition hover:text-[var(--fg)]";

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

  const [availableTags, ratingSummary, treeInfo, inlineInfo, viewer] =
    await Promise.all([
      listActiveTags(),
      getVersionRatingSummary(game.currentVersionId),
      getDerivativeTree(game.id),
      getInlineSourceInfo(game.id, game.versionLabel),
      getCurrentUser(),
    ]);

  const canEdit = canEditGame(viewer, game.authorId);
  const viewerFavIds = viewer
    ? await getUserFavoriteIds(viewer.id)
    : new Set<number>();
  const isFavorited = viewerFavIds.has(game.id);

  const branchCount = Math.max(treeInfo.totalNodes - 1, 0);
  const showSeparateAssetLicense =
    game.licenseAssets && game.licenseAssets !== game.licenseCode;

  return (
    <div className="pb-16">
      <header className="border-b border-[var(--line)] pb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-[12px] text-[var(--muted)] transition hover:text-[var(--fg)]"
        >
          <ArrowLeft className="h-3 w-3" />
          <span>探索作品</span>
        </Link>

        <div className="mt-3 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[var(--fg)] sm:text-[34px]">
              {game.title}
            </h1>
            <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-[var(--muted)]">
              <Link
                href={`/u/${game.authorId}`}
                className="font-medium text-[var(--fg)] underline-offset-4 hover:underline"
              >
                {game.authorNickname}
              </Link>
              <span className="text-[var(--line-strong)]">·</span>
              <span>
                {game.distributionMode === "downloadable" ? "下载运行" : "网页即玩"}
              </span>
              <span className="text-[var(--line-strong)]">·</span>
              <span className="font-mono-num">{game.licenseCode}</span>
              {showSeparateAssetLicense && (
                <span className="font-mono-num">/ 素材 {game.licenseAssets}</span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <FavoriteButton
              gameId={game.id}
              initialCount={game.favoriteCount}
              initialFavorited={isFavorited}
            />
            <CopyLinkButton gameId={game.id} />
          </div>
        </div>

        {treeInfo.parentNode && (
          <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1 text-[13px] text-[var(--muted)]">
            <GitBranch className="h-3.5 w-3.5 shrink-0 self-center text-[var(--accent)]" />
            <span>衍生自</span>
            <Link
              href={`/g/${treeInfo.parentNode.id}`}
              className="font-medium text-[var(--fg)] underline-offset-4 hover:underline"
            >
              《{treeInfo.parentNode.title}》
            </Link>
            <Link
              href={`/u/${treeInfo.parentNode.authorId}`}
              className="hover:text-[var(--fg)] hover:underline underline-offset-4"
            >
              {treeInfo.parentNode.authorNickname}
            </Link>
            {game.changeSummary && (
              <span className="text-[var(--fg)]">— {game.changeSummary}</span>
            )}
          </div>
        )}
      </header>

      <div className="pt-6">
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
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3">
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
          buttonClassName="inline-flex items-center gap-1.5 rounded-md bg-[var(--accent)] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[var(--accent-hover)] cursor-pointer"
        />
        <Link href={`/g/${game.id}/source`} className={GHOST_LINK}>
          <Code2 className="h-3.5 w-3.5" />
          <span>读源码</span>
        </Link>
        <a href={`/api/games/${game.id}/download`} className={GHOST_LINK}>
          <Download className="h-3.5 w-3.5" />
          <span>下载</span>
        </a>
        {canEdit && (
          <Link href={`/g/${game.id}/edit`} className={GHOST_LINK}>
            <Pencil className="h-3.5 w-3.5" />
            <span>编辑</span>
          </Link>
        )}
        <Link href={`/g/${game.id}/tree`} className={GHOST_LINK}>
          <GitBranch className="h-3.5 w-3.5" />
          <span>衍生树</span>
          {branchCount > 0 && (
            <span className="font-mono-num text-[var(--line-strong)]">
              {branchCount}
            </span>
          )}
        </Link>
        {game.repoUrl && game.distributionMode === "web_hosted" && (
          <a
            href={game.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={GHOST_LINK}
          >
            <span>仓库</span>
            <ExternalLink className="h-3 w-3" />
          </a>
        )}
      </div>

      <section className="mt-10 border-t border-[var(--line)] pt-7">
        <h2 className="font-mono-num text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
          关于这个作品
        </h2>
        <p className="mt-3 max-w-[46rem] whitespace-pre-line text-[15px] leading-[1.85] text-[var(--fg)]">
          {game.description || "作者还没有写介绍。可以直接开玩，也可以读源码。"}
        </p>

        {ratingSummary.topTags.length > 0 && (
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-[12px] text-[var(--muted)]">玩家印象</span>
            {ratingSummary.topTags.map((tag) => (
              <span
                key={tag.id}
                className="inline-flex items-baseline gap-1.5 text-[13px] text-[var(--fg)]"
              >
                {tag.name}
                <span className="font-mono-num text-[11px] text-[var(--muted)]">
                  {tag.count}
                </span>
              </span>
            ))}
          </div>
        )}
      </section>

      <section className="mt-10 border-t border-[var(--line)] pt-7">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-mono-num text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
            衍生树
          </h2>
          <span className="text-[12px] text-[var(--muted)]">
            {treeInfo.totalNodes <= 1
              ? "还没有人接着做，你可以是第一个"
              : `共 ${treeInfo.totalNodes} 个作品，${treeInfo.directChildrenCount} 件直接衍生自它`}
          </span>
        </div>
        <DerivativeTreeView
          root={treeInfo.root}
          currentGameId={game.id}
          currentTitle={game.title}
          totalNodes={treeInfo.totalNodes}
          compact
        />
      </section>
    </div>
  );
}
