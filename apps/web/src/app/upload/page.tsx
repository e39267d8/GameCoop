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
      <div>
        <h1 className="text-2xl font-bold">上传开源网页游戏</h1>
        <p className="mt-1 text-xs text-[var(--muted)]">
          当前登录：{user.nickname}（{user.email}）
        </p>
      </div>
      <UploadForm parent={parentInfo} />
    </div>
  );
}
