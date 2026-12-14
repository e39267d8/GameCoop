import Link from "next/link";
import { notFound } from "next/navigation";
import { getAuthorProfile } from "@/server/services/gameService";

export default async function AuthorPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = Number(id);
  if (!Number.isInteger(userId) || userId <= 0) {
    notFound();
  }

  const profile = await getAuthorProfile(userId);
  if (!profile) {
    notFound();
  }

  const { author, authoredGames, totalDerivatives } = profile;

  return (
    <div className="space-y-6">
      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6">
        <h1 className="text-2xl font-bold">{author.nickname}</h1>
        <div className="mt-2 flex flex-wrap gap-4 text-xs text-[var(--muted)]">
          <span>已发布作品：{authoredGames.length} 款</span>
          <span>作品被接着做：{totalDerivatives} 次</span>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">发布的开源作品</h2>
        {authoredGames.length === 0 ? (
          <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-8 text-center text-sm text-[var(--muted)]">
            还没有公开上架的作品。
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {authoredGames.map((g) => (
              <Link
                key={g.id}
                href={`/g/${g.id}`}
                className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--accent)] transition"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold">《{g.title}》</h3>
                  <span className="text-xs text-[var(--muted)]">
                    {g.licenseCode}
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-xs text-[var(--muted)]">
                  {g.description}
                </p>
                {g.parentId && (
                  <div className="mt-2 text-[11px] text-[var(--accent)]">
                    衍生作品（基于 #{g.parentId}）
                  </div>
                )}
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
