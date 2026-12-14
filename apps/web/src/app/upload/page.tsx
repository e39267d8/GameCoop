import { redirect } from "next/navigation";
import { getCurrentUser } from "@/server/services/authService";
import { getGameById } from "@/server/services/gameService";
import { UploadForm } from "@/components/UploadForm";

export default async function UploadPage({
  searchParams,
}: {
  searchParams: Promise<{ parent?: string }>;
}) {
  const { parent } = await searchParams;
  const user = await getCurrentUser();
  if (!user) {
    const nextUrl = parent
      ? `/upload?parent=${encodeURIComponent(parent)}`
      : "/upload";
    redirect(`/login?next=${encodeURIComponent(nextUrl)}`);
  }

  let parentInfo = null;
  if (parent && /^\d+$/.test(parent)) {
    const game = await getGameById(Number(parent));
    if (game) {
      parentInfo = {
        id: game.id,
        title: game.title,
        authorNickname: game.authorNickname,
        licenseCode: game.licenseCode,
        licenseAssets: game.licenseAssets,
      };
    }
  }

  return (
    <div className="mx-auto max-w-2xl pb-16">
      <header className="mb-9 border-b border-[var(--line)] pb-6">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[var(--fg)] sm:text-[34px]">
          发布开源作品
        </h1>
        <p className="mt-3 text-[15px] leading-[1.8] text-[var(--muted)]">
          网页作品或本地工程都可以。发布后源码公开，其他人可以下载并接着做。
        </p>
      </header>
      <UploadForm parent={parentInfo} />
    </div>
  );
}
