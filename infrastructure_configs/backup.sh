#!/usr/bin/env bash
set -e
TIMESTAMP=$(date +"%Y%m%d_%H%M%S")
BACKUP_DIR="/var/backups/discussly"
mkdir -p "$BACKUP_DIR"

echo "1. Backing up PostgreSQL database (discussly)..."
su - postgres -c "pg_dump discussly" | gzip > "$BACKUP_DIR/db_discussly_$TIMESTAMP.sql.gz"

echo "2. Backing up configurations..."
tar -czf "$BACKUP_DIR/config_$TIMESTAMP.tar.gz"     /etc/haproxy/haproxy.cfg     /etc/varnish/default.vcl     /etc/apache2/sites-available/discussly-*.conf     /etc/apache2/ports.conf     /etc/bind/named.conf*     /etc/bind/zones     /etc/modsecurity     /etc/ssl/discussly     /opt/discussly/app/.env     2>/dev/null || true

echo "3. Backing up uploads directory..."
tar -czf "$BACKUP_DIR/uploads_$TIMESTAMP.tar.gz" /opt/discussly/uploads 2>/dev/null || true

chmod 600 "$BACKUP_DIR"/*_$TIMESTAMP.*
echo "Discussly backup completed at $TIMESTAMP."
ls -lh "$BACKUP_DIR"/*_$TIMESTAMP.*
