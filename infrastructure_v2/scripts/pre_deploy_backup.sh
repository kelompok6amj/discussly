#!/bin/bash
# Pre-deploy backup for threads-redesign deployment
set -euo pipefail
TS=$(date +%Y%m%d_%H%M%S)
DIR=/var/backups/discussly
mkdir -p "$DIR"

# DB dump
sudo -u postgres pg_dump discussly > "$DIR/db_pre_threads_$TS.sql"
sha256sum "$DIR/db_pre_threads_$TS.sql" > "$DIR/db_pre_threads_$TS.sha256"

# Current app tarball
tar -czf "$DIR/app_pre_threads_$TS.tar.gz" -C /opt/discussly app 2>/dev/null || true

# Telemetry snapshot (current state)
cp /var/lib/discussly/infra-snapshot.json "$DIR/infra_snapshot_pre_threads_$TS.json" 2>/dev/null || true

ls -la "$DIR" | tail -5
echo "BACKUP_TS=$TS"
