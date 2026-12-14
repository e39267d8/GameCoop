import Link from "next/link";
import { notFound } from "next/navigation";
import { getDerivativeTree, getGameById } from "@/server/services/gameService";
import { DerivativeTreeView } from "@/components/DerivativeTreeView";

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

  const game = await getGameById(gameId);
  if (!game) notFound();

  const { root, totalNodes } = await getDerivativeTree(gameId);

  return (
    <div className="mx-auto max-w-4xl pb-16">
      <header className="border-b border-[var(--line)] pb-6">
        <Link
          href={`/g/${game.id}`}
          className="text-[12px] text-[var(--muted)] transition hover:text-[var(--fg)]"
        >
          ← 返回《{game.title}》
        </Link>
        <h1 className="mt-3 text-[28px] font-bold leading-tight tracking-tight text-[var(--fg)] sm:text-[34px]">
          衍生树
        </h1>
        <p className="mt-2 text-[13px] text-[var(--muted)]">
          共 {totalNodes} 个作品。每个节点都能单独打开、下载、接着做。
        </p>
      </header>

      <div className="pt-7">
        <DerivativeTreeView
          root={root}
          currentGameId={game.id}
          currentTitle={game.title}
          totalNodes={totalNodes}
        />
      </div>
    </div>
  );
}
