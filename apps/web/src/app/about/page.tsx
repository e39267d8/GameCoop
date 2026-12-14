import { SITE_NAME } from "@/lib/config";

const PLEDGES = [
  "玩、读源码、下载、接着做，永远免费。",
  "排名不卖。榜单只看真实游玩和评价。",
  "衍生作品永远署原作者的名。",
  "平台本身也开源。代码在公开仓库，协议 AGPL-3.0。",
  "账目每月公开。",
];

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl pb-16">
      <header className="border-b border-[var(--line)] pb-8">
        <h1 className="text-[28px] font-bold leading-tight tracking-tight text-[var(--fg)] sm:text-[34px]">
          关于与公约
        </h1>
        <p className="mt-3 max-w-[42rem] text-[15px] leading-[1.85] text-[var(--muted)]">
          {SITE_NAME} 是一个开源互动作品社区：网页作品打开就能玩，大型工程整包下载。源码全部公开，任何人都可以带走代码，用自己的
          AI 工具改成新版本，再发回来。
        </p>
      </header>

      <section className="border-b border-[var(--line)] py-10">
        <h2 className="font-mono-num text-[11px] font-medium uppercase tracking-[0.16em] text-[var(--muted)]">
          社区公约
        </h2>
        <ol className="mt-6 space-y-5">
          {PLEDGES.map((pledge, i) => (
            <li key={pledge} className="grid grid-cols-[2rem_1fr] gap-4">
              <span className="font-mono-num pt-1 text-[12px] text-[var(--line-strong)]">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="text-[17px] leading-[1.6] text-[var(--fg)]">
                {pledge}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="grid gap-x-10 gap-y-9 border-b border-[var(--line)] py-10 sm:grid-cols-2">
        <div className="space-y-2">
          <h3 className="text-[15px] font-semibold text-[var(--fg)]">评价规则</h3>
          <p className="text-[13px] leading-[1.85] text-[var(--muted)]">
            玩满 30 秒才能评价，只计算真正在操作的时长。同一设备对同一版本只能评价一次，可以随时修改。
          </p>
        </div>

        <div className="space-y-2">
          <h3 className="text-[15px] font-semibold text-[var(--fg)]">
            隐私与数据
          </h3>
          <p className="text-[13px] leading-[1.85] text-[var(--muted)]">
            我们记录匿名设备标识、游玩时长和评价，用于排序。IP
            只保存加盐哈希。邮箱只在发布作品时收集。
          </p>
        </div>

        <div className="space-y-2 sm:col-span-2">
          <h3 className="text-[15px] font-semibold text-[var(--fg)]">
            版权投诉
          </h3>
          <p className="text-[13px] leading-[1.85] text-[var(--muted)]">
            认为某个作品侵犯了你的权利，写信到 report@gamecoop.org，注明作品编号。核实后
            48 小时内下架。
          </p>
        </div>
      </section>

      <section className="pt-10">
        <div className="flex items-baseline justify-between gap-4">
          <h3 className="text-[15px] font-semibold text-[var(--fg)]">账目</h3>
          <span className="font-mono-num text-[12px] text-[var(--muted)]">
            2026 年 12 月 · 起步期
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[var(--line)] text-left text-[11px] font-medium uppercase tracking-[0.1em] text-[var(--muted)]">
                <th className="py-2 pr-4 font-medium">日期</th>
                <th className="py-2 pr-4 font-medium">项目</th>
                <th className="py-2 pr-4 text-right font-medium">支出</th>
                <th className="py-2 text-right font-medium">收入</th>
              </tr>
            </thead>
            <tbody>
              <tr className="border-b border-[var(--line)]">
                <td className="py-3 pr-4 font-mono-num text-[var(--muted)]">
                  2026-12
                </td>
                <td className="py-3 pr-4 text-[var(--fg)]">
                  域名（gamecoop.org、gcoopbox.com）
                </td>
                <td className="py-3 pr-4 text-right font-mono-num text-[var(--muted)]">
                  团队自费
                </td>
                <td className="py-3 text-right font-mono-num text-[var(--muted)]">
                  —
                </td>
              </tr>
              <tr className="border-b border-[var(--line)]">
                <td className="py-3 pr-4 font-mono-num text-[var(--muted)]">
                  2026-12
                </td>
                <td className="py-3 pr-4 text-[var(--fg)]">轻量服务器</td>
                <td className="py-3 pr-4 text-right font-mono-num text-[var(--muted)]">
                  团队自费
                </td>
                <td className="py-3 text-right font-mono-num text-[var(--muted)]">
                  —
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-[var(--muted)]">
          起步期的域名和服务器由团队自费。满首月后公布具体金额与赞助收入。
        </p>
      </section>
    </div>
  );
}
