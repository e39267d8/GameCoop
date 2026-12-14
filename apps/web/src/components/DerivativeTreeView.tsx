import Link from "next/link";
import { Download, GitBranch, Maximize2, Play } from "lucide-react";
import type { TreeNode } from "@/server/services/gameService";

interface DerivativeTreeViewProps {
  root: TreeNode | null;
  currentGameId: number;
  currentTitle: string;
  totalNodes: number;
  compact?: boolean;
}

function TreeBranch({
  node,
  currentGameId,
  depth = 0,
}: {
  node: TreeNode;
  currentGameId: number;
  depth?: number;
}) {
  const isCurrent = node.id === currentGameId;

  return (
    <li className="space-y-2">
      <div
        className={`rounded-md border px-3.5 py-2.5 transition ${
          isCurrent
            ? "border-[var(--accent)] bg-[var(--accent-soft)]/70"
            : "border-[var(--line)] bg-[var(--bg)]/60 hover:border-[var(--line-strong)] hover:bg-[var(--surface)]"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {node.distributionMode === "downloadable" ? (
              <Download className="h-3.5 w-3.5 text-[var(--muted)]" />
            ) : (
              <Play className="h-3.5 w-3.5 text-[var(--accent)]" />
            )}
            <Link
              href={`/g/${node.id}`}
              className="font-semibold text-[var(--fg)] hover:text-[var(--accent)] transition"
            >
              {node.title}
            </Link>
            {depth === 0 && (
              <span className="rounded border border-[var(--line)] bg-[var(--surface)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--muted)]">
                原作
              </span>
            )}
            {isCurrent && (
              <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-medium text-white">
                当前
              </span>
            )}
          </div>

          <div className="flex items-center gap-2.5 text-xs text-[var(--muted)]">
            <Link
              href={`/u/${node.authorId}`}
              className="hover:text-[var(--fg)]"
            >
              {node.authorNickname}
            </Link>
            <span className="font-mono-num text-[11px]">{node.licenseCode}</span>
          </div>
        </div>

        {depth > 0 && node.changeSummary && (
          <div className="mt-1.5 pl-5 text-xs text-[var(--muted)]">
            改动：<span className="text-[var(--fg)]">{node.changeSummary}</span>
          </div>
        )}
      </div>

      {node.children.length > 0 && (
        <ul className="ml-4 space-y-2 border-l border-[var(--line-strong)] pl-4">
          {node.children.map((child) => (
            <TreeBranch
              key={child.id}
              node={child}
              currentGameId={currentGameId}
              depth={depth + 1}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function DerivativeTreeView({
  root,
  currentGameId,
  currentTitle,
  totalNodes,
  compact = false,
}: DerivativeTreeViewProps) {
  const derivativeCount = Math.max(totalNodes - 1, 0);

  return (
    <section className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <GitBranch className="h-4 w-4 text-[var(--accent)]" />
            <h2 className="text-sm font-semibold text-[var(--fg)]">衍生树</h2>
            <span className="rounded bg-[var(--surface-2)] px-2 py-0.5 font-mono-num text-[11px] text-[var(--muted)]">
              {derivativeCount > 0 ? `${derivativeCount} 个分支` : "还没有分支"}
            </span>
          </div>
          <p className="text-xs text-[var(--muted)]">
            每个节点保留署名和这次改了哪里。任何一条分支都可以再分出新支。
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {compact && (
            <Link
              href={`/g/${currentGameId}/tree`}
              className="inline-flex items-center gap-1 rounded-md border border-[var(--line)] bg-[var(--surface)] px-2.5 py-1.5 text-xs font-medium text-[var(--fg)] hover:bg-[var(--surface-2)] transition"
            >
              <Maximize2 className="h-3 w-3 text-[var(--muted)]" />
              <span>全屏</span>
            </Link>
          )}
          <Link
            href={`/upload?parent=${currentGameId}`}
            className="rounded-md bg-[var(--accent)] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[var(--accent-hover)] transition"
          >
            从《{currentTitle.slice(0, 12)}》接着做
          </Link>
        </div>
      </div>

      {root && totalNodes > 1 ? (
        <ul className="space-y-2">
          <TreeBranch node={root} currentGameId={currentGameId} depth={0} />
        </ul>
      ) : (
        <div className="rounded-md border border-dashed border-[var(--line-strong)] bg-[var(--bg)] px-4 py-6 text-center text-xs text-[var(--muted)]">
          《{currentTitle}》是这棵树的起点。从它发布第一个衍生作品，第一条分支就长出来了。
        </div>
      )}
    </section>
  );
}
