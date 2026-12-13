import Link from "next/link";
import { redirect } from "next/navigation";
import {
  db,
  devices,
  events,
  games,
  gameVersions,
  ratings,
  users,
} from "@opengame/db";
import { desc, eq, sql } from "drizzle-orm";
import { getCurrentUser } from "@/lib/auth";
import { AdminGameActions } from "@/components/AdminGameActions";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login?next=/admin");
  }
  if (user.role !== "admin" && user.role !== "reviewer") {
    return (
      <div className="mx-auto max-w-lg rounded-xl border border-[var(--line)] bg-[var(--surface)] p-6 text-center space-y-2">
        <h1 className="text-lg font-bold">无后台权限</h1>
        <p className="text-xs text-[var(--muted)]">
          当前账号（{user.email}）不是审核员或管理员。可在服务器环境变量{" "}
          <code>ADMIN_EMAILS</code> 中配置管理员邮箱。
        </p>
      </div>
    );
  }

  let rows: Array<{
    id: number;
    title: string;
    status: string;
    isFeatured: boolean;
    licenseCode: string;
    parentId: number | null;
    authorNickname: string;
    sizeBytes: number | null;
    externalHosts: string[] | null;
    createdAt: Date;
  }> = [];

  let stats = {
    totalGames: 0,
    pendingReview: 0,
    totalDevices: 0,
    totalRatings: 0,
    sourceViews: 0,
    continueClicks: 0,
  };

  try {
    rows = await db
      .select({
        id: games.id,
        title: games.title,
        status: games.status,
        isFeatured: games.isFeatured,
        licenseCode: games.licenseCode,
        parentId: games.parentId,
        authorNickname: users.nickname,
        sizeBytes: gameVersions.sizeBytes,
        externalHosts: gameVersions.externalHosts,
        createdAt: games.createdAt,
      })
      .from(games)
      .innerJoin(users, eq(games.authorId, users.id))
      .leftJoin(gameVersions, eq(games.currentVersionId, gameVersions.id))
      .orderBy(desc(games.createdAt))
      .limit(100);

    const [devCnt] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(devices);
    const [ratCnt] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(ratings);
    const [srcCnt] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(events)
      .where(eq(events.name, "view_source"));
    const [contCnt] = await db
      .select({ c: sql<number>`count(*)::int` })
      .from(events)
      .where(eq(events.name, "continue_click"));

    stats = {
      totalGames: rows.length,
      pendingReview: rows.filter((r) => r.status === "review").length,
      totalDevices: devCnt?.c ?? 0,
      totalRatings: ratCnt?.c ?? 0,
      sourceViews: srcCnt?.c ?? 0,
      continueClicks: contCnt?.c ?? 0,
    };
  } catch {
    // DB unavailable
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">管理后台</h1>
          <p className="text-xs text-[var(--muted)]">
            审核队列、作品管理与 V0.1 核心指标一览
          </p>
        </div>
        <Link
          href="/upload"
          className="rounded-lg bg-[var(--accent)] px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
        >
          + 管理员直接上架作品
        </Link>
      </div>

      {/* 6 key V0.1 numbers */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "作品总数", value: stats.totalGames },
          { label: "待审核积压", value: stats.pendingReview },
          { label: "独立设备数", value: stats.totalDevices },
          { label: "有效评价数", value: stats.totalRatings },
          { label: "看源码次数", value: stats.sourceViews },
          { label: "点接着做次数", value: stats.continueClicks },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4"
          >
            <div className="text-xs text-[var(--muted)]">{item.label}</div>
            <div className="mt-1 text-2xl font-bold">{item.value}</div>
          </div>
        ))}
      </div>

      {/* Games table */}
      <div className="overflow-x-auto rounded-xl border border-[var(--line)] bg-[var(--surface)]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3">作品</th>
              <th className="px-4 py-3">状态</th>
              <th className="px-4 py-3">作者 / 协议</th>
              <th className="px-4 py-3">外链域名扫描</th>
              <th className="px-4 py-3">操作</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--line)]">
            {rows.map((g) => (
              <tr key={g.id}>
                <td className="px-4 py-3">
                  <div className="font-semibold text-sm">
                    <Link
                      href={`/g/${g.id}`}
                      className="hover:text-[var(--accent)]"
                    >
                      #{g.id} 《{g.title}》
                    </Link>
                    {g.isFeatured && (
                      <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] text-amber-800">
                        本周精选
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex gap-2 text-[11px] text-[var(--muted)]">
                    <Link
                      href={`/g/${g.id}/source`}
                      className="underline hover:text-[var(--accent)]"
                    >
                      检查源码
                    </Link>
                    {g.parentId && <span>衍生自 #{g.parentId}</span>}
                    {g.sizeBytes != null && (
                      <span>{(g.sizeBytes / 1024).toFixed(1)} KB</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 font-medium ${
                      g.status === "live"
                        ? "bg-[var(--ok-soft)] text-[var(--ok)]"
                        : g.status === "review"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {g.status === "live"
                      ? "已上线"
                      : g.status === "review"
                      ? "待审核"
                      : g.status}
                  </span>
                </td>
                <td className="px-4 py-3 text-[var(--muted)]">
                  <div>{g.authorNickname}</div>
                  <div>{g.licenseCode}</div>
                </td>
                <td className="px-4 py-3 text-[var(--muted)] max-w-[200px]">
                  {g.externalHosts && g.externalHosts.length > 0 ? (
                    <span className="text-amber-700 break-all">
                      {g.externalHosts.join(", ")}
                    </span>
                  ) : (
                    <span className="text-[var(--ok)]">无外链</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  <AdminGameActions
                    gameId={g.id}
                    status={g.status}
                    isFeatured={g.isFeatured}
                  />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-8 text-center text-[var(--muted)]"
                >
                  暂无作品记录（或数据库未连接）
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
