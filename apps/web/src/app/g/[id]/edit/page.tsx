import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/server/services/authService";
import { canEditGame, getEditableGame } from "@/server/services/gameEditService";
import { EditGameForm } from "@/components/EditGameForm";

export default async function EditGamePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const gameId = Number(id);
  if (!Number.isInteger(gameId) || gameId <= 0) {
    notFound();
  }

  const user = await getCurrentUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/g/${gameId}/edit`)}`);
  }

  const game = await getEditableGame(gameId);
  if (!game) {
    notFound();
  }
  if (!canEditGame(user, game.authorId)) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-2xl pb-16">
      <header className="mb-9 border-b border-[var(--line)] pb-6">
        <Link
          href={`/g/${game.id}`}
          className="text-[12px] text-[var(--muted)] transition hover:text-[var(--fg)]"
        >
          ← 返回《{game.title}》
        </Link>
        <h1 className="mt-3 text-[28px] font-bold leading-tight tracking-tight text-[var(--fg)] sm:text-[34px]">
          编辑作品
        </h1>
        <p className="mt-3 text-[15px] leading-[1.8] text-[var(--muted)]">
          标题、介绍、封面、仓库和运行说明可以随时改。文件、协议和原作关系发布后固定。
        </p>
      </header>

      <EditGameForm game={game} />
    </div>
  );
}
