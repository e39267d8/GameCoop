import { SITE_NAME } from "@/lib/config";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <section className="space-y-3">
        <h1 className="text-3xl font-bold tracking-tight">
          关于 {SITE_NAME} 与社区公约
        </h1>
        <p className="text-sm text-[var(--muted)] leading-relaxed">
          {SITE_NAME} 是一个开源网页游戏社区。玩家在浏览器里直接玩，代码全部公开，任何人都可以拿走代码，用自己的
          AI 工具改成新版本，再发回社区。
        </p>
      </section>

      <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 space-y-4">
        <h2 className="text-lg font-bold">{SITE_NAME} 五条公约</h2>
        <ol className="space-y-3 text-sm leading-relaxed">
          <li className="flex gap-3">
            <span className="font-bold text-[var(--accent)]">1.</span>
            <span>
              <strong>玩、上传、看源码、下载、接着做，永远免费。</strong>
              不设付费墙，不限下载次数。
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-bold text-[var(--accent)]">2.</span>
            <span>
              <strong>排名不卖。</strong>
              榜单只由玩家的真实游玩和评价决定，赞助方也买不到位置。
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-bold text-[var(--accent)]">3.</span>
            <span>
              <strong>署名永远跟着作品走。</strong>
              每个衍生作品都显示它来自谁，原作者永远看得到自己的作品被谁接着做了。
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-bold text-[var(--accent)]">4.</span>
            <span>
              <strong>平台本身也开源。</strong>
              网站代码采用 AGPL-3.0 协议公开发布，社区随时可以监督甚至自建分站。
            </span>
          </li>
          <li className="flex gap-3">
            <span className="font-bold text-[var(--accent)]">5.</span>
            <span>
              <strong>账目公开。</strong>
              服务器花费与赞助收入每月在此公开。
            </span>
          </li>
        </ol>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2 text-sm">
          <h2 className="font-bold">30 秒真实游玩评价规则</h2>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            只有页面在前台可见、且最近 15 秒内有真实键鼠/触屏操作的时间才计入“有效秒”。玩满
            30 秒后才解锁推荐与标签评价，挂机和未试玩无法刷好评。
          </p>
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2 text-sm">
          <h2 className="font-bold">隐私与数据说明</h2>
          <p className="text-xs text-[var(--muted)] leading-relaxed">
            游玩与评价无需登录，仅使用本地随机设备 UUID 记录有效时长与防重复评价；IP
            仅以每月轮换的加盐哈希形式存储。上传作品需绑定邮箱用于作者署名与通知。
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2 text-sm">
        <h2 className="font-bold">版权投诉与下架处理</h2>
        <p className="text-xs text-[var(--muted)] leading-relaxed">
          上传者须对其上传的代码与素材拥有合法开源授权。如发现未经授权搬运、侵权素材或不适内容，请在游戏评价中选择问题反馈标签，或发送邮件至{" "}
          <code className="rounded bg-[var(--bg)] px-1.5 py-0.5">
            report@gamecoop.org
          </code>
          ，核实后将在 48 小时内下架处理。
        </p>
      </section>

      <section className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-5 space-y-2 text-sm">
        <h2 className="font-bold">每月账目公开</h2>
        <p className="text-xs text-[var(--muted)]">
          2026 年 12 月（起步期）：由团队自费承担域名（gamecoop.org + gcoopbox.com）与轻量服务器费用，上线满首月后公布完整明细。
        </p>
      </section>
    </div>
  );
}
