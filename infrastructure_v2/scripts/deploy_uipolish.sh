#!/bin/bash
# Deploy UI polish v2 rolling restart
set -euo pipefail
SRC=/opt/discussly/staging_uipolish
APP=/opt/discussly/app

systemctl stop discussly-app-a discussly-app-b
rsync -a --delete --exclude='.env' --exclude='node_modules/.cache' "$SRC/" "$APP/"
chown -R discussly:discussly "$APP"

if [ ! -f "$APP/node_modules/@prisma/engines/schema-engine" ] && [ -f /opt/discussly/engines/schema-engine ]; then
  mkdir -p "$APP/node_modules/@prisma/engines"
  cp /opt/discussly/engines/schema-engine "$APP/node_modules/@prisma/engines/schema-engine"
  chown -R discussly:discussly "$APP/node_modules/@prisma"
fi

echo "a444859-uipolish" > "$APP/DEPLOY_COMMIT"
chown discussly:discussly "$APP/DEPLOY_COMMIT"

systemctl start discussly-app-a
sleep 6
curl -fsS http://127.0.0.1:3101/api/health > /dev/null
echo "app-a healthy"
systemctl start discussly-app-b
sleep 6
curl -fsS http://127.0.0.1:3102/api/health > /dev/null
echo "app-b healthy"
echo "DEPLOY_OK"
