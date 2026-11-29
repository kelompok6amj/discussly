#!/bin/bash
set -u
echo "===HEALTH==="
curl -fsS http://127.0.0.1:3101/api/health && echo
curl -fsS http://127.0.0.1:3102/api/health && echo
echo "===HTTPS_LOCAL==="
curl -sk https://localhost/api/health && echo
echo "===CAMPUS==="
curl -sk --resolve discussly.test:443:10.33.109.75 https://discussly.test/api/health && echo
echo "===PAGES==="
for p in / /login /register /search /notifications /messages /saved /settings; do code=$(curl -sk -o /dev/null -w '%{http_code}' https://localhost$p); echo "$p $code"; done
echo "===API==="
for p in /api/posts /api/search?q=test /api/notifications /api/messages/conversations; do code=$(curl -sk -o /dev/null -w '%{http_code}' "https://localhost$p"); echo "$p $code"; done
echo "===AUTH_GUARD==="
for p in /api/admin/infrastructure; do code=$(curl -sk -o /dev/null -w '%{http_code}' https://localhost$p); echo "$p $code"; done
echo "===SERVICES==="
for s in haproxy varnish apache2 memcached postgresql named discussly-app-a discussly-app-b discussly-telemetry.timer; do printf "%s=%s " "$s" "$(systemctl is-active $s)"; done; echo
echo "===HEADERS==="
curl -skI https://localhost/ 2>&1 | grep -iE 'strict-transport|x-frame|x-content-type|referrer-policy|x-varnish-cache' | head -6
echo "===MARKER==="
cat /opt/discussly/app/DEPLOY_COMMIT
echo "===VERSION==="
grep '"version"' /opt/discussly/app/package.json | head -1
echo "===UI_CHECK==="
curl -sk https://localhost/ | grep -o 'max-w-\[640px\]' | head -1
curl -sk https://localhost/ | grep -c 'open-composer' || true
echo "===DONE==="
