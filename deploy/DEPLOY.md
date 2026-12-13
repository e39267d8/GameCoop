# GameCoop 生产部署指南（Ubuntu 24.04 + Docker + Caddy）

本指南适用于香港 2核2G（及以上）Ubuntu 24.04 服务器，自动为 `gamecoop.org` 和 `*.gcoopbox.com` 签发并续期 HTTPS 证书。

---

## 1. 首次登录服务器并初始化环境

SSH 登录服务器后执行：

```bash
# 克隆你的公开仓库到 /opt/gamecoop（或用 scp 上传代码）
sudo mkdir -p /opt/gamecoop
sudo chown -R $USER:$USER /opt/gamecoop
cd /opt/gamecoop
git clone https://github.com/e39267d8/GameCoop.git .

# 运行初始化脚本（自动开 2GB Swap + 装 Docker + 配 22/80/443 防火墙）
sudo bash deploy/init-server.sh
```

## 2. 创建生产环境变量文件 `.env.prod`

在 `/opt/gamecoop/.env.prod` 中填入真实配置（**切勿提交到 Git**）：

```bash
cat > /opt/gamecoop/.env.prod << 'EOF'
NEXT_PUBLIC_SITE_NAME=GameCoop
NEXT_PUBLIC_APP_URL=https://gamecoop.org
NEXT_PUBLIC_PLAY_PROTOCOL=https
NEXT_PUBLIC_PLAY_DOMAIN=gcoopbox.com

POSTGRES_USER=gamecoop
POSTGRES_PASSWORD=<替换为一个32位强密码>
POSTGRES_DB=gamecoop

IP_HASH_SALT=<随机字符串，每月轮换一次>
SESSION_SECRET=<替换为一个64位随机字符串>

# 管理员邮箱（多个用英文逗号隔开），登录后自动获得 /admin 权限
ADMIN_EMAILS=<填你的常用邮箱>

# Resend 发信配置
RESEND_API_KEY=<填你的 re_xxxx 密钥>
EMAIL_FROM=GameCoop <noreply@gamecoop.org>

# Caddy 自动签发 *.gcoopbox.com 泛域名证书用
CLOUDFLARE_API_TOKEN=<填你的 Cloudflare API Token>
ACME_EMAIL=<填你的常用邮箱>
EOF
chmod 600 /opt/gamecoop/.env.prod
```

## 3. 启动服务并初始化数据库

```bash
cd /opt/gamecoop

# 构建并后台启动 postgres + web + runner + caddy
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build

# 推送数据库表结构并写入 12 个初始标签和示例游戏《弹弹球》
docker exec -it gamecoop-web npm run db:push --workspace=@opengame/db
docker exec -it gamecoop-web npm run db:seed --workspace=@opengame/db
```

## 4. 验证上线

1. 浏览器打开 `https://gamecoop.org`，确认首页正常显示且左上角有 HTTPS 小锁。
2. 点开《弹弹球》，确认游戏画面正常加载（来自 `https://g1.gcoopbox.com/v1/`），操作后有效时长进度条开始走动。
3. 点击右上角 **登录**，输入 `ADMIN_EMAILS` 里配置的邮箱，收到 Resend 验证码登录后即可进入 `/admin` 审核后台与 `/upload` 上传首批作品！

## 5. 配置每日凌晨 4 点自动备份

```bash
chmod +x /opt/gamecoop/deploy/backup.sh
(crontab -l 2>/dev/null; echo "0 4 * * * /opt/gamecoop/deploy/backup.sh >> /var/log/gamecoop-backup.log 2>&1") | crontab -
```

## 6. 以后更新代码

```bash
cd /opt/gamecoop
git pull
docker compose --env-file .env.prod -f docker-compose.prod.yml up -d --build
```
