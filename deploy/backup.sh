#!/usr/bin/env bash
set -euo pipefail

# Daily backup script for GameCoop PostgreSQL + static game files
# Add to crontab: 0 4 * * * /opt/gamecoop/deploy/backup.sh

APP_DIR="${APP_DIR:-/opt/gamecoop}"
BACKUP_DIR="${BACKUP_DIR:-/var/backups/gamecoop}"
RETENTION_DAYS="${RETENTION_DAYS:-7}"
DATE="$(date +%Y%m%d-%H%M%S)"

mkdir -p "$BACKUP_DIR"

source "$APP_DIR/.env.prod"

echo "[$DATE] Backing up PostgreSQL..."
docker exec gamecoop-postgres pg_dump -U "${POSTGRES_USER:-gamecoop}" "${POSTGRES_DB:-gamecoop}" \
  | gzip > "$BACKUP_DIR/db-${DATE}.sql.gz"

echo "[$DATE] Backing up storage/games..."
tar -czf "$BACKUP_DIR/games-${DATE}.tar.gz" -C "$APP_DIR" storage/games

echo "[$DATE] Pruning backups older than ${RETENTION_DAYS} days..."
find "$BACKUP_DIR" -type f -mtime +"$RETENTION_DAYS" -delete

echo "[$DATE] Backup completed."
