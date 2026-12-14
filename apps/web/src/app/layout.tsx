import type { Metadata } from "next";
import Link from "next/link";
import Script from "next/script";
import { SITE_NAME } from "@/lib/config";
import { getCurrentUser } from "@/server/services/authService";
import { LogoutButton } from "@/components/LogoutButton";
import "./globals.css";

export const metadata: Metadata = {
  title: `${SITE_NAME} · 开源游戏与可衍生作品社区`,
  description:
    "源码全部公开的开源游戏与 3D 创意作品社区。支持网页即玩与一键下载本地运行，用你的 AI 工具接着做，长出属于社区的衍生树。",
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
      <body className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/95 text-slate-100 backdrop-blur">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link
              href="/"
              className="flex items-center gap-2.5 font-bold text-lg tracking-tight text-white"
            >
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-violet-600 text-sm font-extrabold text-white shadow-sm">
                GC
              </span>
              <span>{SITE_NAME}</span>
              <span className="rounded-full border border-indigo-400/30 bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                开源共创
              </span>
            </Link>

            <nav className="flex flex-wrap items-center gap-5 text-sm text-slate-300">
              <Link href="/" className="hover:text-white transition">
                探索作品
              </Link>
              <Link
                href="/upload"
                className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 transition"
              >
                + 发布作品
              </Link>
              <Link href="/about" className="hover:text-white transition">
                公约与关于
              </Link>
              {user ? (
                <div className="flex items-center gap-3 border-l border-slate-800 pl-4 text-xs">
                  <Link
                    href={`/u/${user.id}`}
                    className="font-medium text-white hover:text-indigo-300"
                  >
                    {user.nickname}
                  </Link>
                  {(user.role === "admin" || user.role === "reviewer") && (
                    <Link
                      href="/admin"
                      className="rounded-md bg-indigo-500/20 border border-indigo-400/30 px-2 py-0.5 font-medium text-indigo-200 hover:bg-indigo-500/30"
                    >
                      后台
                    </Link>
                  )}
                  <LogoutButton />
                </div>
              ) : (
                <Link
                  href="/login"
                  className="rounded-lg border border-slate-700 px-3 py-1 text-xs font-medium text-slate-200 hover:border-slate-500 hover:text-white transition"
                >
                  登录
                </Link>
              )}
            </nav>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-7">
          {children}
        </main>

        <footer className="border-t border-[var(--line)] bg-[var(--surface)] py-6 text-center text-xs text-[var(--muted)]">
          <div className="mx-auto max-w-6xl px-4 flex flex-wrap items-center justify-between gap-2">
            <span>
              {SITE_NAME} (gamecoop.org) · 平台代码 AGPL-3.0 开源
            </span>
            <span>玩、看源码、下载、接着做，永远免费 · 署名永远跟着作品走</span>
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
