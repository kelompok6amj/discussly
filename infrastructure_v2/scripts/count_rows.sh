#!/bin/bash
set -euo pipefail
sudo -n -u postgres psql -d discussly -t -A -c 'SELECT count(*) FROM "User";'
sudo -n -u postgres psql -d discussly -t -A -c 'SELECT count(*) FROM "Follow";'
sudo -n -u postgres psql -d discussly -t -A -c 'SELECT count(*) FROM "Post";'
sudo -n -u postgres psql -d discussly -t -A -c 'SELECT count(*) FROM "Like";'
