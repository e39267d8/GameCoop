import Link from "next/link";
import { notFound } from "next/navigation";
import { getGameById } from "@/lib/games";
import { getDerivativeTree, type TreeNode } from "@/lib/tree";

function renderNode(node: TreeNode, currentGameId: number, depth = 0) {
  const isCurrent = node.id === currentGameId;
  return (
    <li key={node.id} className="space-y-2">
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm ${
          isCurrent
            ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
            : "border-[var(--line)] bg-[var(--surface)]"
        }`}
      >
        <div className="flex items-center gap-2">
          {depth > 0 && <span className="font-mono text-[var(--muted)]">└─</span>}
          <Link
            href={`/g/${node.id}`}
            className="font-semibold hover:text-[var(--accent)]"
          >
            《{node.title}》
          </Link>
          {depth === 0 && (
            <span className="rounded-full bg-[var(--bg)] px-2 py-0.5 text-[11px] text-[var(--muted)] border border-[var(--line)]">
              原作
            </span>
          )}
          {isCurrent && (
            <span className="rounded-full bg-[var(--accent)] px-2 py-0.5 text-[11px] text-white">
              当前作品
            </span>
          )}
        </div>
        <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
          <Link href={`/u/${node.authorId}`} className="hover:text-[var(--accent)]">
            by {node.authorNickname}
          </Link>
          <span>{node.licenseCode}</span>
          <span>#{node.id}</span>
        </div>
      </div>

      {node.children.length > 0 && (
        <ul className="ml-6 space-y-2 border-l border-[var(--line)] pl-4">
          {node.children.map((child) =>
            renderNode(child, currentGameId, depth + 1)
          )}
        </ul>
      )}
    </li>
  );
}

export default async function DerivativeTreePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const gameId = Number(id);
  if (!Number.isInteger(gameId) || gameId <= 0) {
    notFound();
  }

  const { game } = await getGameById(gameId);
  if (!game) notFound();

  const { root, totalNodes } = await getDerivativeTree(gameId);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link
            href={`/g/${game.id}`}
            className="text-xs text-[var(--muted)] hover:text-[var(--accent)]"
          >
            ← 返回试玩《{game.title}》
          </Link>
          <h1 className="mt-1 text-2xl font-bold">衍生树</h1>
          <p className="mt-1 text-xs text-[var(--muted)]">
            署名永远跟着作品走。共 {Math.max(totalNodes, 1)} 个公开作品节点。
          </p>
        </div>

        <Link
          href={`/upload?parent=${game.id}`}
          className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          基于《{game.title}》发布衍生作品
        </Link>
      </div>

      {root ? (
        <ul className="space-y-2">{renderNode(root, game.id, 0)}</ul>
      ) : (
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 text-sm text-[var(--muted)]">
          《{game.title}》目前还没有已公开的衍生作品，欢迎点“接着做”成为第一个改编者！
        </div>
      )}
    </div>
  );
}
