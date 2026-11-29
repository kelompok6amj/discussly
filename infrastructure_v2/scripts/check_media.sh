#!/bin/bash
set -euo pipefail
sudo -n -u postgres psql -d discussly -t -A -c 'SELECT "mediaUrl" FROM "Post" WHERE "mediaUrl" IS NOT NULL LIMIT 3;'
echo "---uploads dir---"
ls /opt/discussly/uploads 2>/dev/null | head -5 || echo "empty or missing"
