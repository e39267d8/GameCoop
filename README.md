# OpenGame

开源网页游戏社区：玩家在浏览器里直接玩，代码全部公开，任何人都可以拿走代码、用自己的 AI 工具接着做，再发布衍生作品。

## OpenGame 公约

1. **玩、上传、看源码、下载、接着做，永远免费。** 不设付费墙，不限下载次数。
2. **排名不卖。** 榜单只由玩家的真实游玩和评价决定，赞助方也买不到位置。
3. **署名永远跟着作品走。** 每个衍生作品都显示它来自谁，原作者永远看得到自己的作品被谁接着做了。
4. **平台本身也开源。** 网站代码以 AGPL-3.0 协议公开发布。
5. **账目公开。** 服务器成本与赞助收入每月公开。

## 目录结构

- `apps/web` — 主站前端与 API（Next.js App Router + TypeScript + Tailwind CSS）
- `apps/runner` — 游戏运行域服务（独立子域静态文件服务 + 自动注入平台垫片 `shim.js`）
- `packages/db` — PostgreSQL 数据表定义、迁移与种子脚本（Drizzle ORM）
- `storage/games` — 静态游戏文件目录（按 `<game_id>/<version_label>/` 存放，服务端永不执行用户代码）

## 本地开发

```bash
# 1. 启动本地 PostgreSQL
docker compose up -d

# 2. 安装依赖
npm install

# 3. 推送表结构并写入种子数据
npm run db:push
npm run db:seed

# 4. 分别启动运行域和主站
npm run dev:runner   # 运行在 http://g1.localhost:3001
npm run dev:web      # 运行在 http://localhost:3000
```

## 开源协议

平台代码采用 [AGPL-3.0](LICENSE) 协议开源。社区托管的游戏作品各自遵循作者声明的开源协议（默认代码 MIT，素材 CC BY 4.0）。
