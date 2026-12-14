import Link from "next/link";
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
        className={`rounded-xl border px-3.5 py-2.5 transition ${
          isCurrent
            ? "border-indigo-500 bg-indigo-50/70 shadow-2xs"
            : "border-[var(--line)] bg-[var(--surface)] hover:border-slate-300"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            {depth > 0 && (
              <span className="font-mono text-xs text-[var(--muted)]">└─</span>
            )}
            <span className="text-xs" title={node.distributionMode === "downloadable" ? "本地下载" : "网页即玩"}>
              {node.distributionMode === "downloadable" ? "📦" : "🌐"}
            </span>
            <Link
              href={`/g/${node.id}`}
              className={`font-semibold hover:text-[var(--accent)] ${
                isCurrent ? "text-indigo-900" : "text-[var(--fg)]"
              }`}
            >
              《{node.title}》
            </Link>
            {depth === 0 && (
              <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                原作
              </span>
            )}
            {isCurrent && (
              <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-medium text-white">
                当前查看
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
            <Link
              href={`/u/${node.authorId}`}
              className="hover:text-[var(--accent)]"
            >
              by {node.authorNickname}
            </Link>
            <span className="font-mono text-[11px]">{node.licenseCode}</span>
            <span className="font-mono text-[11px]">#{node.id}</span>
          </div>
        </div>

        {depth > 0 && node.changeSummary && (
          <div className="mt-1.5 ml-6 rounded-md bg-[var(--bg)] px-2.5 py-1 text-xs text-[var(--muted)]">
            <span className="font-medium text-[var(--fg)]">改动：</span>
            {node.changeSummary}
          </div>
        )}
      </div>

      {node.children.length > 0 && (
        <ul className="ml-5 space-y-2 border-l-2 border-indigo-200/70 pl-4">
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
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-base font-bold text-[var(--fg)]">
              🌿 作品衍生树
            </h2>
            <span className="rounded-full bg-[var(--accent-soft)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent)]">
              {derivativeCount > 0
                ? `${derivativeCount} 个衍生分支`
                : "等待第一个衍生分支"}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            每个节点都保留完整署名与改动脉络，任何人都可以从任意节点继续往外长出新分支。
          </p>
        </div>

        <div className="flex items-center gap-2">
          {compact && (
            <Link
              href={`/g/${currentGameId}/tree`}
              className="rounded-lg border border-[var(--line)] bg-[var(--bg)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)]"
            >
              独立全屏视图
            </Link>
          )}
          <Link
            href={`/upload?parent=${currentGameId}`}
            className="rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90"
          >
            + 基于《{currentTitle.slice(0, 10)}》发布衍生
          </Link>
        </div>
      </div>

      {root && totalNodes > 0 ? (
        <ul className="space-y-2">
          <TreeBranch node={root} currentGameId={currentGameId} depth={0} />
        </ul>
      ) : (
        <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--bg)] p-6 text-center text-xs text-[var(--muted)]">
          《{currentTitle}》目前是这棵树的根节点，还没有已公开的衍生作品。点击上方“接着做”或“发布衍生”，成为第一个长出新分支的共创者！
        </div>
      )}
    </section>
  );
}
