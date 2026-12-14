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
    <div className="space-y-5">
      <div>
        <Link
          href={`/g/${game.id}`}
          className="text-xs text-[var(--muted)] hover:text-[var(--accent)]"
        >
          ← 返回作品《{game.title}》
        </Link>
        <h1 className="mt-1 text-2xl font-bold">《{game.title}》完整衍生树</h1>
      </div>

      <DerivativeTreeView
        root={root}
        currentGameId={game.id}
        currentTitle={game.title}
        totalNodes={totalNodes}
      />
    </div>
  );
}
