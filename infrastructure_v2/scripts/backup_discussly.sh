#!/usr/bin/env bash
set -euo pipefail

TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="${BACKUP_DIR:-/var/backups/discussly}"
DB_NAME="${DB_NAME:-discussly}"
DB_USER="${DB_USER:-postgres}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
umask 077
mkdir -p "$BACKUP_DIR"

echo "[backup] db=$DB_NAME ts=$TIMESTAMP"
sudo -u "$DB_USER" pg_dump --format=custom --file="$BACKUP_DIR/db_${DB_NAME}_${TIMESTAMP}.dump" "$DB_NAME"

echo "[backup] configs"
tar -czf "$BACKUP_DIR/config_${TIMESTAMP}.tar.gz" \
  /etc/haproxy/haproxy.cfg \
  /etc/varnish/default.vcl \
  /etc/apache2/sites-available/discussly-*.conf \
  /etc/apache2/ports.conf \
  /etc/bind/named.conf* \
  /etc/bind/zones \
  /etc/modsecurity \
  /etc/ssl/discussly \
  /etc/systemd/system/discussly-app-*.service \
  2>/dev/null || true

echo "[backup] uploads"
tar -czf "$BACKUP_DIR/uploads_${TIMESTAMP}.tar.gz" /opt/discussly/uploads 2>/dev/null || true

# Optional env backup - contains secrets; store with strict perms and consider encryption.
if [ -f /etc/discussly/discussly-app.env ]; then
  cp /etc/discussly/discussly-app.env "$BACKUP_DIR/env_${TIMESTAMP}.env"
  chmod 600 "$BACKUP_DIR/env_${TIMESTAMP}.env"
fi

find "$BACKUP_DIR" -type f -name "*_${TIMESTAMP}*" -exec chmod 600 {} \;
find "$BACKUP_DIR" -type f -mtime +"$RETENTION_DAYS" -name "db_${DB_NAME}_*.dump" -delete || true
find "$BACKUP_DIR" -type f -mtime +"$RETENTION_DAYS" -name "config_*.tar.gz" -delete || true
find "$BACKUP_DIR" -type f -mtime +"$RETENTION_DAYS" -name "uploads_*.tar.gz" -delete || true

( cd "$BACKUP_DIR" && sha256sum "db_${DB_NAME}_${TIMESTAMP}.dump" "config_${TIMESTAMP}.tar.gz" "uploads_${TIMESTAMP}.tar.gz" > "checksums_${TIMESTAMP}.sha256" 2>/dev/null || true )
chmod 600 "$BACKUP_DIR"/checksums_${TIMESTAMP}.sha256 2>/dev/null || true

echo "[backup] done"
ls -lh "$BACKUP_DIR"/*_${TIMESTAMP}* 2>/dev/null || true
