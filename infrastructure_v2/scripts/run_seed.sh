#!/bin/bash
# Run the synthetic-profile seed on the VPS as discussly user with env sourced.
# Files expected in /tmp: seed_data.js, seed-plan.js (compiled), seed_profiles.js
set -euo pipefail
cd /opt/discussly/app
cp /tmp/seed_data.js /tmp/seed-plan.js /tmp/seed_profiles.js ./
chown discussly:discussly ./seed_data.js ./seed-plan.js ./seed_profiles.js
set -a
. /etc/discussly/discussly-app.env
set +a
sudo -n -u discussly env DATABASE_URL="$DATABASE_URL" node ./seed_profiles.js
rm -f ./seed_data.js ./seed-plan.js ./seed_profiles.js
