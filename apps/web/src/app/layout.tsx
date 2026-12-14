import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { GitBranch } from "lucide-react";
import { SITE_NAME } from "@/lib/config";
import { getCurrentUser } from "@/server/services/authService";
import { LogoutButton } from "@/components/LogoutButton";
import { NavLinks } from "@/components/NavLinks";
import "./globals.css";

export const metadata: Metadata = {
  title: `${SITE_NAME} · 开源互动作品社区`,
  description:
    "网页作品打开就能玩，大型工程整包下载。源码、协议、署名全部公开，任何人都能从任意一条分支继续做下去。",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  const cfAnalyticsToken = process.env.NEXT_PUBLIC_CF_ANALYTICS_TOKEN;

  return (
    <html lang="zh-CN">
      <body className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--fg)]">
        <header className="sticky top-0 z-30 border-b border-[var(--line)] bg-[var(--surface)]/95 backdrop-blur-sm">
          <div className="mx-auto flex h-14 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-6">
              <Link
                href="/"
                className="flex items-center gap-2.5 text-[var(--fg)] group"
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[var(--fg)] text-white transition group-hover:bg-[var(--accent)]">
                  <GitBranch className="h-4 w-4" strokeWidth={2.2} />
                </span>
                <span className="text-[15px] font-bold tracking-tight">
                  {SITE_NAME}
                </span>
                <span className="hidden sm:inline-block rounded border border-[var(--line)] bg-[var(--bg)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--muted)]">
                  开源 · 可衍生
                </span>
              </Link>

              <NavLinks />
            </div>

            <div className="flex items-center gap-2 sm:gap-3 text-[13px]">
              {user ? (
                <div className="flex items-center gap-2.5 text-xs">
                  <Link
                    href={`/u/${user.id}`}
                    className="font-semibold text-[var(--fg)] hover:text-[var(--accent)] transition"
                  >
                    {user.nickname}
                  </Link>
                  <span className="text-[var(--line-strong)]">|</span>
                  <Link
                    href={`/u/${user.id}`}
                    className="hidden sm:inline text-[var(--muted)] hover:text-[var(--fg)] transition"
                  >
                    我的作品
                  </Link>
                  {(user.role === "admin" || user.role === "reviewer") && (
                    <>
                      <span className="hidden sm:inline text-[var(--line-strong)]">
                        |
                      </span>
                      <Link
                        href="/admin"
                        className="rounded bg-[var(--accent-soft)] px-2 py-0.5 font-medium text-[var(--accent)] hover:opacity-90"
                      >
                        审核
                      </Link>
                    </>
                  )}
                  <span className="text-[var(--line-strong)]">|</span>
                  <LogoutButton />
                </div>
              ) : (
                <Link
                  href="/login"
                  className="rounded-md border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1.5 text-xs font-medium text-[var(--fg)] hover:border-[var(--fg)] transition"
                >
                  登录
                </Link>
              )}
            </div>
          </div>
          <NavLinks mobile />
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>

        <footer className="border-t border-[var(--line)] bg-[var(--surface)] py-7 text-xs text-[var(--muted)]">
          <div className="mx-auto flex max-w-[1360px] flex-col gap-3 px-4 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
            <div className="space-y-1">
              <div className="font-medium text-[var(--fg)]">
                {SITE_NAME} · gamecoop.org · 平台代码以 AGPL-3.0 开源
              </div>
              <div className="flex items-center gap-3">
                <Link href="/about" className="hover:text-[var(--fg)] underline-offset-4 hover:underline">
                  社区公约
                </Link>
                <a
                  href="https://github.com/e39267d8/GameCoop"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-[var(--fg)] underline-offset-4 hover:underline"
                >
                  平台源码
                </a>
              </div>
            </div>
            <div className="space-y-1 sm:text-right">
              <div>玩、读源码、下载、接着做，永久免费</div>
              <div>署名随作品走，不因衍生而消失</div>
            </div>
          </div>
        </footer>

        {cfAnalyticsToken && (
          <Script
            defer
            src="https://static.cloudflareinsights.com/beacon.min.js"
            data-cf-beacon={JSON.stringify({ token: cfAnalyticsToken })}
          />
        )}
      </body>
    </html>
  );
}
