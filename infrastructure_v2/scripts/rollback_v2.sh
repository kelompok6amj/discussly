#!/usr/bin/env bash
set -euo pipefail

# Discussly V2 rollback script (TEMPLATE - approval gated)
# Usage: sudo ./rollback_v2.sh <known-good-commit>

APP_DIR="${APP_DIR:-/opt/discussly/app}"
TARGET_COMMIT="${1:-}"
SERVICE_A="discussly-app-a"
SERVICE_B="discussly-app-b"

if [ -z "$TARGET_COMMIT" ]; then
  echo "Usage: $0 <known-good-commit>" >&2
  exit 1
fi

echo "[rollback] confirming target commit exists"
cd "$APP_DIR"
git fetch --all
git rev-parse --verify "$TARGET_COMMIT^{commit}" >/dev/null

echo "[rollback] checking out $TARGET_COMMIT"
git checkout "$TARGET_COMMIT"

echo "[rollback] install/build"
cd "$APP_DIR/discussly"
npm ci
npx prisma generate
npm run build

echo "[rollback] restarting services"
sudo systemctl restart "$SERVICE_A"
sleep 5
curl -fsS http://127.0.0.1:3101/api/health >/dev/null
sudo systemctl restart "$SERVICE_B"
sleep 5
curl -fsS http://127.0.0.1:3102/api/health >/dev/null

echo "[rollback] complete - verify app, DB compatibility, and infra health"
