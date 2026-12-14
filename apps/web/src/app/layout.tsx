import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/config";
import { getCurrentUser } from "@/server/services/authService";
import { LogoutButton } from "@/components/LogoutButton";
import "./globals.css";

export const metadata: Metadata = {
  title: `${SITE_NAME} · 开源网页游戏社区`,
  description:
    "玩家在浏览器里直接玩，代码全部公开，任何人都可以拿走代码，用自己的 AI 工具接着做，再发布衍生作品。",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  return (
    <html lang="zh-CN">
      <body className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-20 border-b border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link
              href="/"
              className="flex items-center gap-2 font-bold text-lg tracking-tight text-[var(--fg)]"
            >
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent)] text-sm text-white">
                GC
              </span>
              <span>{SITE_NAME}</span>
              <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-medium text-[var(--accent)]">
                V0.1
              </span>
            </Link>

            <nav className="flex flex-wrap items-center gap-4 text-sm text-[var(--muted)]">
              <Link href="/" className="hover:text-[var(--fg)]">
                首页
              </Link>
              <Link href="/upload" className="hover:text-[var(--fg)]">
                上传作品
              </Link>
              <Link href="/about" className="hover:text-[var(--fg)]">
                关于与公约
              </Link>
              {user ? (
                <div className="flex items-center gap-3 border-l border-[var(--line)] pl-3 text-xs">
                  <Link
                    href={`/u/${user.id}`}
                    className="font-medium text-[var(--fg)] hover:text-[var(--accent)]"
                  >
                    {user.nickname}
                  </Link>
                  {(user.role === "admin" || user.role === "reviewer") && (
                    <Link
                      href="/admin"
                      className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent)]"
                    >
                      后台
                    </Link>
                  )}
                  <LogoutButton />
                </div>
              ) : (
                <Link
                  href="/login"
                  className="rounded-lg border border-[var(--line)] px-3 py-1 text-xs font-medium text-[var(--fg)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  登录
                </Link>
              )}
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
          {children}
        </main>

        <footer className="border-t border-[var(--line)] py-6 text-center text-xs text-[var(--muted)]">
          {SITE_NAME} (gamecoop.org) · 平台代码 AGPL-3.0 开源 · 玩、看源码、下载、接着做，永远免费
        </footer>
      </body>
    </html>
  );
}
