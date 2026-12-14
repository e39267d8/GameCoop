#!/usr/bin/env bash
set -euo pipefail

# Daily backup script for GameCoop PostgreSQL + static game files
# Add to crontab: 0 4 * * * /opt/gamecoop/deploy/backup.sh

APP_DIR="${APP_DIR:-/opt/gamecoop}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/gamecoop}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"
DATE="$(date +%Y%m%d-%H%M%S)"

mkdir -p "$BACKUP_DIR"

# Safely read only POSTGRES_USER and POSTGRES_DB without executing .env.prod as shell
get_env_val() {
  local key="$1"
  local default="$2"
  local val=""
  if [ -f "$APP_DIR/.env.prod" ]; then
    val="$(grep -E "^${key}=" "$APP_DIR/.env.prod" | tail -n 1 | cut -d'=' -f2- | tr -d '\r' | sed -E 's/^"(.*)"$/\1/; s/^\x27(.*)\x27$/\1/')"
  fi
  echo "${val:-$default}"
}

PG_USER="$(get_env_val POSTGRES_USER gamecoop)"
PG_DB="$(get_env_val POSTGRES_DB gamecoop)"

echo "[$DATE] Backing up PostgreSQL (${PG_DB})..."
docker exec gamecoop-postgres pg_dump -U "$PG_USER" "$PG_DB" \
  | gzip > "$BACKUP_DIR/db-${DATE}.sql.gz"

echo "[$DATE] Backing up storage/games..."
tar -czf "$BACKUP_DIR/games-${DATE}.tar.gz" -C "$APP_DIR" storage/games

echo "[$DATE] Pruning backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -type f -mtime +"$RETENTION_DAYS" -delete

echo "[$DATE] Backup completed."
