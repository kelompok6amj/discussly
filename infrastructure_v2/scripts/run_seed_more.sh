#!/bin/bash
# Run the extra-profiles seed on VPS as discussly user.
set -euo pipefail
cd /opt/discussly/app
cp /tmp/seed_more_data.js /tmp/seed-plan.js /tmp/seed_more_profiles.js ./
chown discussly:discussly ./seed_more_data.js ./seed-plan.js ./seed_more_profiles.js
set -a
. /etc/discussly/discussly-app.env
set +a
sudo -n -u discussly env DATABASE_URL="$DATABASE_URL" node ./seed_more_profiles.js
rm -f ./seed_more_data.js ./seed-plan.js ./seed_more_profiles.js
