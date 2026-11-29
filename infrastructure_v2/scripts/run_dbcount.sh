#!/bin/bash
set -euo pipefail
cd /opt/discussly/app
cp /tmp/dbcount.js ./dbcount.js
chown discussly:discussly ./dbcount.js
# Run as discussly with the env file sourced (values never printed)
set -a
. /etc/discussly/discussly-app.env
set +a
sudo -n -u discussly env DATABASE_URL="$DATABASE_URL" node ./dbcount.js
rm -f ./dbcount.js
