import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { Gamepad2 } from "lucide-react";
import { SITE_NAME } from "@/lib/config";
import { getCurrentUser } from "@/server/services/authService";
import { LogoutButton } from "@/components/LogoutButton";
import { NavLinks } from "@/components/NavLinks";
import { HeaderSearch } from "@/components/HeaderSearch";
import "./globals.css";

export const metadata: Metadata = {
  title: `${SITE_NAME} · 开源游戏与互动作品社区`,
  description:
    "GameCoop 是一个开放、自由、共享的开源游戏社区。在这里发现、试玩、下载和接着做开源游戏，让创意被更多人看见。",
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
        <header className="sticky top-0 z-40 border-b border-white/10 bg-[#121324]/95 text-white backdrop-blur-md">
          <div className="mx-auto flex h-15 max-w-[1360px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-6">
              <Link
                href="/"
                className="flex items-center gap-2.5 text-white group shrink-0"
              >
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white text-[#121324] transition group-hover:bg-[#7c5cff] group-hover:text-white">
                  <Gamepad2 className="h-4.5 w-4.5" strokeWidth={2.2} />
                </span>
                <span className="text-[16px] font-bold tracking-tight">
                  {SITE_NAME}
                </span>
              </Link>

              <NavLinks />
            </div>

            <div className="flex items-center gap-3 sm:gap-4 text-[13px]">
              <Suspense fallback={null}>
                <HeaderSearch />
              </Suspense>

              {user ? (
                <div className="flex items-center gap-2.5 text-xs">
                  <Link
                    href={`/u/${user.id}`}
                    className="font-semibold text-white hover:text-[#b4a3ff] transition"
                  >
                    {user.nickname}
                  </Link>
                  {(user.role === "admin" || user.role === "reviewer") && (
                    <>
                      <span className="text-white/20">|</span>
                      <Link
                        href="/admin"
                        className="text-slate-300 hover:text-white transition"
                      >
                        后台
                      </Link>
                    </>
                  )}
                  <span className="text-white/20">|</span>
                  <LogoutButton />
                </div>
              ) : (
                <Link
                  href="/login"
                  className="rounded-lg border border-white/15 bg-white/8 px-3.5 py-1.5 text-xs font-medium text-white hover:border-[#7c5cff] hover:bg-[#6d4aff]/20 transition"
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
                <Link
                  href="/about"
                  className="hover:text-[var(--fg)] underline-offset-4 hover:underline"
                >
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
              <div>源码公开，衍生脉络留在社区</div>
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
