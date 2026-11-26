#!/usr/bin/env bash
set -euo pipefail

# Isolated restore verification. NEVER target production DB.
# Usage: sudo ./restore_verify.sh /var/backups/discussly/db_discussly_YYYYMMDD_HHMMSS.dump

DUMP_FILE="${1:-}"
TEST_DB="${TEST_DB:-discussly_restore_test}"
DB_USER="${DB_USER:-postgres}"

if [ -z "$DUMP_FILE" ] || [ ! -f "$DUMP_FILE" ]; then
  echo "Usage: $0 /path/to/db_dump.dump" >&2
  exit 1
fi
if [ "$TEST_DB" = "discussly" ]; then
  echo "Refusing to restore into production database." >&2
  exit 1
fi

echo "[restore-verify] creating isolated db $TEST_DB"
sudo -u "$DB_USER" psql -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$TEST_DB\";"
sudo -u "$DB_USER" psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE \"$TEST_DB\";"

echo "[restore-verify] restoring dump"
sudo -u "$DB_USER" pg_restore --clean --if-exists --no-owner --no-privileges -d "$TEST_DB" "$DUMP_FILE"

echo "[restore-verify] basic integrity checks"
sudo -u "$DB_USER" psql -d "$TEST_DB" -v ON_ERROR_STOP=1 <<'SQL'
SELECT 'users' t, count(*) c FROM "User";
SELECT 'posts' t, count(*) c FROM "Post";
SELECT 'sessions' t, count(*) c FROM "Session";
SELECT 'follows' t, count(*) c FROM "Follow";
SELECT 'reports' t, count(*) c FROM "Report";
SQL

echo "[restore-verify] schema checks"
sudo -u "$DB_USER" psql -d "$TEST_DB" -c "\dt"

echo "[restore-verify] dropping isolated db"
sudo -u "$DB_USER" psql -v ON_ERROR_STOP=1 -c "DROP DATABASE IF EXISTS \"$TEST_DB\";"

echo "[restore-verify] PASS"
