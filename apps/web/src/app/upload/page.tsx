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
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="space-y-1 border-b border-[var(--line)] pb-4">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--fg)]">
          发布开源作品
        </h1>
        <p className="text-xs text-[var(--muted)]">
          网页作品或本地工程都可以。发布后源码公开，其他人可以下载并接着做。
        </p>
      </div>
      <UploadForm parent={parentInfo} />
    </div>
  );
}
