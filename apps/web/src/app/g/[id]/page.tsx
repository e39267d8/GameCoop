import Link from "next/link";
import { notFound } from "next/navigation";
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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <Link
            href="/"
            className="text-xs text-[var(--muted)] hover:text-[var(--accent)]"
          >
            ← 返回作品列表
          </Link>
          <h1 className="mt-1 text-2xl font-bold">《{game.title}》</h1>
        </div>
        <div className="text-xs text-[var(--muted)]">
          作者：
          <Link
            href={`/u/${game.authorId}`}
            className="underline hover:text-[var(--accent)]"
          >
            {game.authorNickname}
          </Link>{" "}
          · 代码协议：{game.licenseCode} · 素材协议：{game.licenseAssets} ·
          短链：/{game.id}
        </div>
      </div>

      {treeInfo.parentNode && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-xs text-slate-800 space-y-1">
          <div>
            🌿 衍生作品 · 改编自{" "}
            <Link
              href={`/g/${treeInfo.parentNode.id}`}
              className="font-semibold text-indigo-700 underline"
            >
              《{treeInfo.parentNode.title}》
            </Link>{" "}
            by{" "}
            <Link
              href={`/u/${treeInfo.parentNode.authorId}`}
              className="underline"
            >
              {treeInfo.parentNode.authorNickname}
            </Link>
          </div>
          {game.changeSummary && (
            <div className="text-slate-600">
              <strong className="text-slate-800">本次改动：</strong>
              {game.changeSummary}
            </div>
          )}
        </div>
      )}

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

      {/* Core Action Bar: View Source / Download / Continue Building / Derivative Tree */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/g/${game.id}/source`}
            className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-1.5 text-sm text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition"
          >
            查看源码
          </Link>
          <a
            href={`/api/games/${game.id}/download`}
            className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-1.5 text-sm text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition"
          >
            下载代码
          </a>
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
            href={`/g/${game.id}/tree`}
            className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-1.5 text-sm text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition"
          >
            衍生树 ({Math.max(treeInfo.totalNodes - 1, 0)})
          </Link>
          {game.repoUrl && game.distributionMode === "web_hosted" && (
            <a
              href={game.repoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3.5 py-1.5 text-sm text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)] transition"
            >
              开源仓库 ↗
            </a>
          )}
        </div>
        <div className="text-xs text-[var(--muted)]">
          {game.licenseCode} · 被接着做 {treeInfo.directChildrenCount} 次
        </div>
      </div>

      <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 text-sm text-[var(--muted)] leading-relaxed space-y-2">
        <h2 className="font-semibold text-[var(--fg)]">作品介绍</h2>
        <p>{game.description}</p>
        {ratingSummary.topTags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2">
            <span className="text-xs text-[var(--muted)]">玩家印象：</span>
            {ratingSummary.topTags.map((tag) => (
              <span
                key={tag.id}
                className="rounded-full bg-[var(--bg)] border border-[var(--line)] px-2.5 py-0.5 text-xs text-[var(--fg)]"
              >
                {tag.name} · {tag.count}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Embedded First-Class Derivative Tree */}
      <DerivativeTreeView
        root={treeInfo.root}
        currentGameId={game.id}
        currentTitle={game.title}
        totalNodes={treeInfo.totalNodes}
        compact
      />
    </div>
  );
}
