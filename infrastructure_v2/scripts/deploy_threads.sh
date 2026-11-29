#!/bin/bash
# Deploy threads-redesign (c6b3673) to /opt/discussly/app from local build
set -euo pipefail
SRC=/opt/discussly/staging_threads
APP=/opt/discussly/app

# Stage: stop apps, rsync new build, restart rolling
systemctl stop discussly-app-a discussly-app-b

# rsync staged release into app dir (preserve .env)
rsync -a --delete --exclude='.env' --exclude='node_modules/.cache' "$SRC/" "$APP/"

# Ownership
chown -R discussly:discussly "$APP"

# Prisma generate already done in staging; ensure schema engine present
if [ ! -f "$APP/node_modules/@prisma/engines/schema-engine" ] && [ -f /opt/discussly/engines/schema-engine ]; then
  mkdir -p "$APP/node_modules/@prisma/engines"
  cp /opt/discussly/engines/schema-engine "$APP/node_modules/@prisma/engines/schema-engine"
  chown -R discussly:discussly "$APP/node_modules/@prisma"
fi

# Write deploy marker
echo "c6b3673-threads-redesign" > "$APP/DEPLOY_COMMIT"
chown discussly:discussly "$APP/DEPLOY_COMMIT"

# Rolling restart: A first, health check, then B
systemctl start discussly-app-a
sleep 6
curl -fsS http://127.0.0.1:3101/api/health > /dev/null
echo "app-a healthy"

systemctl start discussly-app-b
sleep 6
curl -fsS http://127.0.0.1:3102/api/health > /dev/null
echo "app-b healthy"

echo "DEPLOY_OK"
