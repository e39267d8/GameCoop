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
      <section className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
          {author.nickname}
        </h1>
        <div className="mt-2 flex flex-wrap gap-4 font-mono-num text-xs text-[var(--muted)]">
          <span>已发布 {authoredGames.length} 个作品</span>
          <span>被接着做 {totalDerivatives} 次</span>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[var(--fg)]">已发布作品</h2>
        {authoredGames.length === 0 ? (
          <div className="rounded-lg border border-dashed border-[var(--line-strong)] bg-[var(--surface)] p-8 text-center text-xs text-[var(--muted)]">
            还没有公开上架的作品。
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {authoredGames.map((g) => (
              <Link
                key={g.id}
                href={`/g/${g.id}`}
                className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-4 hover:border-[var(--line-strong)] transition space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-semibold text-sm text-[var(--fg)]">
                    {g.title}
                  </h3>
                  <span className="font-mono-num text-[11px] text-[var(--muted)]">
                    {g.licenseCode}
                  </span>
                </div>
                <p className="line-clamp-2 text-xs text-[var(--muted)] leading-relaxed">
                  {g.description || "暂无介绍。可以直接开始，也可以看源码。"}
                </p>
                {g.parentId && (
                  <div className="pt-1 font-mono-num text-[11px] text-[var(--accent)]">
                    衍生自 #{g.parentId}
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
