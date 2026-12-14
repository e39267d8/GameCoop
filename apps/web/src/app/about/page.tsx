import { SITE_NAME } from "@/lib/config";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section className="space-y-3 border-b border-[var(--line)] pb-6">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--fg)]">
          关于与公约
        </h1>
        <p className="text-sm text-[var(--muted)] leading-relaxed">
          {SITE_NAME} 是一个开源互动作品社区：网页作品打开就能玩，大型工程整包下载。源码全部公开，任何人都可以带走代码，用自己的
          AI 工具改成新版本，再发回来。
        </p>
      </section>

      <section className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-6 space-y-4">
        <h2 className="text-base font-bold text-[var(--fg)]">社区公约</h2>
        <ol className="space-y-3 text-sm leading-relaxed text-[var(--fg)]">
          <li className="flex gap-3">
            <span className="font-mono-num font-semibold text-[var(--accent)]">
              01
            </span>
            <span>玩、读源码、下载、接着做，永远免费。</span>
          </li>
          <li className="flex gap-3">
            <span className="font-mono-num font-semibold text-[var(--accent)]">
              02
            </span>
            <span>排名不卖。榜单只看真实游玩和评价。</span>
          </li>
          <li className="flex gap-3">
            <span className="font-mono-num font-semibold text-[var(--accent)]">
              03
            </span>
            <span>衍生作品永远署原作者的名。</span>
          </li>
          <li className="flex gap-3">
            <span className="font-mono-num font-semibold text-[var(--accent)]">
              04
            </span>
            <span>平台本身也开源。代码在公开仓库，协议 AGPL-3.0。</span>
          </li>
          <li className="flex gap-3">
            <span className="font-mono-num font-semibold text-[var(--accent)]">
              05
            </span>
            <span>账目每月公开。</span>
          </li>
        </ol>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2">
          <h2 className="text-sm font-semibold text-[var(--fg)]">评价规则</h2>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            玩满 30 秒才能评价，只计算真正在操作的时长。同一设备对同一版本只能评价一次，可以随时修改。
          </p>
        </div>

        <div className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2">
          <h2 className="text-sm font-semibold text-[var(--fg)]">隐私与数据</h2>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            我们记录匿名设备标识、游玩时长和评价，用于排序。IP
            只保存加盐哈希。邮箱只在发布作品时收集。
          </p>
        </div>
      </section>

      <section className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2">
        <h2 className="text-sm font-semibold text-[var(--fg)]">版权投诉</h2>
        <p className="text-xs text-[var(--muted)] leading-relaxed">
          认为某个作品侵犯了你的权利，写信到{" "}
          <code className="rounded bg-[var(--bg)] px-1.5 py-0.5 font-mono-num text-[var(--fg)]">
            report@gamecoop.org
          </code>
          ，注明作品编号。核实后 48 小时内下架。
        </p>
      </section>

      <section className="rounded-lg border border-[var(--line)] bg-[var(--surface)] p-5 space-y-3">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold text-[var(--fg)]">账目</h2>
          <span className="font-mono-num text-xs text-[var(--muted)]">
            2026 年 12 月 · 起步期
          </span>
        </div>
        <div className="overflow-hidden rounded-md border border-[var(--line)]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--line)] bg-[var(--bg)] text-[var(--muted)]">
              <tr>
                <th className="px-3.5 py-2 font-medium">支出</th>
                <th className="px-3.5 py-2 font-medium">收入</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--line)] text-[var(--fg)]">
              <tr>
                <td className="px-3.5 py-2.5">
                  域名（gamecoop.org + gcoopbox.com）与轻量服务器，起步期由团队自费，满首月后公布明细
                </td>
                <td className="px-3.5 py-2.5 font-mono-num text-[var(--muted)]">
                  ¥0
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
