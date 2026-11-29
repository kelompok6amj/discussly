#!/bin/bash
set -euo pipefail
cd /opt/discussly/app
cp /tmp/create_admin.js ./create_admin.js
chown discussly:discussly ./create_admin.js
set -a
. /etc/discussly/discussly-app.env
set +a
sudo -n -u discussly env DATABASE_URL="$DATABASE_URL" node ./create_admin.js
rm -f ./create_admin.js
