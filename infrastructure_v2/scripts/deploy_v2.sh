#!/usr/bin/env bash
set -euo pipefail

# Discussly V2 deployment script (TEMPLATE - approval gated)
# DO NOT RUN WITHOUT: owner approval, fresh backup, isolated validation, rollback readiness.

APP_DIR="${APP_DIR:-/opt/discussly/app}"
BRANCH="${BRANCH:-feat/discussly-v2-engineering-overhaul}"
SERVICE_A="discussly-app-a"
SERVICE_B="discussly-app-b"
HEALTH_URL="http://127.0.0.1:3101/api/health"

echo "[deploy] PRECHECK: confirm approval, backup freshness, and rollback readiness"
test -d "$APP_DIR/.git"
cd "$APP_DIR"

echo "[deploy] fetching branch $BRANCH"
git fetch origin "$BRANCH"
git checkout "$BRANCH"
git pull --ff-only origin "$BRANCH"

echo "[deploy] install deps"
cd "$APP_DIR/discussly"
npm ci

echo "[deploy] prisma generate (no production migrate without approval)"
npx prisma generate

echo "[deploy] build"
npm run build

echo "[deploy] restart A then health check"
sudo systemctl restart "$SERVICE_A"
sleep 5
curl -fsS http://127.0.0.1:3101/api/health >/dev/null

echo "[deploy] restart B then health check"
sudo systemctl restart "$SERVICE_B"
sleep 5
curl -fsS http://127.0.0.1:3102/api/health >/dev/null

echo "[deploy] edge health"
curl -fsS -k https://localhost/api/health >/dev/null || true

echo "[deploy] DONE (verify manually: HAProxy stats, logs, UI smoke, Command Center)"
