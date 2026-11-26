# Discussly V2 — Controlled Deployment Package (Campus VPS)

**Status:** READY_FOR_CONTROLLED_DEPLOYMENT (pending consolidated owner approval)  
**Branch:** `feat/discussly-v2-engineering-overhaul` (push to GitHub before deploy)  
**Target:** `a1-6@100.104.162.20` (Tailscale temp) / campus `10.33.109.75`  
**Expected downtime:** ~2-5 minutes during rolling app restart; longer if infra config/service changes are applied. Plan 15-minute maintenance window.

## 0. Approval gate (STOP HERE until owner approves)
Production mutations require explicit owner approval for: DB migration, systemd/env changes, infra config apply, service restart/reload, UFW/DNS/TLS/WAF changes, telemetry collector install, Tailscale closure. **No production mutation performed by agent.**

## 1. Pre-deploy backup and recovery
```bash
ssh a1-6@100.104.162.20
sudo -i
export TS=$(date +%Y%m%d_%H%M%S)
export BK=/var/backups/discussly
mkdir -p "$BK"

# Fresh DB backup (custom format)
sudo -u postgres pg_dump --format=custom --file="$BK/db_discussly_${TS}.dump" discussly
sha256sum "$BK/db_discussly_${TS}.dump" > "$BK/db_discussly_${TS}.dump.sha256"

# Config/env/uploads backup
tar -czf "$BK/config_${TS}.tar.gz" /etc/haproxy /etc/varnish /etc/apache2/sites-enabled /etc/apache2/ports.conf /etc/bind/named.conf.options /etc/memcached.conf /etc/netdata/netdata.conf /etc/systemd/system/discussly-app-*.service /etc/discussly 2>/dev/null || true
tar -czf "$BK/uploads_${TS}.tar.gz" /opt/discussly/uploads 2>/dev/null || true
sha256sum "$BK"/config_${TS}.tar.gz "$BK"/uploads_${TS}.tar.gz > "$BK/checksums_${TS}.sha256"
ls -lh "$BK"/*${TS}*
```
**Recovery (DB):** restore into isolated DB first for verification; production restore only with approval.
```bash
# Isolated verify
sudo -u postgres createdb discussly_restore_test
sudo -u postgres pg_restore --clean --if-exists --no-owner --no-privileges -d discussly_restore_test "$BK/db_discussly_${TS}.dump"
sudo -u postgres psql -d discussly_restore_test -c 'SELECT count(*) FROM "User"; SELECT count(*) FROM "Post";'
sudo -u postgres dropdb discussly_restore_test

# Production rollback (APPROVAL REQUIRED, causes downtime/data-loss window risk)
# sudo systemctl stop discussly-app-a discussly-app-b
# sudo -u postgres dropdb discussly && sudo -u postgres createdb discussly
# sudo -u postgres pg_restore --no-owner --no-privileges -d discussly "$BK/db_discussly_${TS}.dump"
# redeploy previous known-good commit, restart services
```

## 2. Database migration sequence (additive)
Migrations are additive. Run after backup, before/with app rollout as approved.
```bash
cd /opt/discussly/app
git fetch origin feat/discussly-v2-engineering-overhaul
git checkout feat/discussly-v2-engineering-overhaul
git pull --ff-only origin feat/discussly-v2-engineering-overhaul

cd /opt/discussly/app/discussly
# Ensure DATABASE_URL points to production discussly DB via /etc/discussly/discussly-app.env
set -a; source /etc/discussly/discussly-app.env; set +a
npx prisma migrate deploy
npx prisma migrate status
```
**Notes:** `20261125000000_v2_additive_overhaul` and `20261126000000_add_user_banner` are additive. No destructive migration. Verify row counts before/after.

## 3. Infrastructure config changes (review, diff, then apply with approval)
Do **not** blindly overwrite. Diff first:
```bash
sudo diff -u /etc/haproxy/haproxy.cfg /opt/discussly/app/infrastructure_v2/haproxy/haproxy.cfg || true
sudo diff -u /etc/varnish/default.vcl /opt/discussly/app/infrastructure_v2/varnish/default.vcl || true
sudo diff -u /etc/apache2/sites-available/discussly-a.conf /opt/discussly/app/infrastructure_v2/apache/discussly-a.conf || true
sudo diff -u /etc/memcached.conf /opt/discussly/app/infrastructure_v2/memcached/memcached.conf || true
sudo diff -u /etc/bind/named.conf.options /opt/discussly/app/infrastructure_v2/bind9/named.conf.options || true
```
Validate before reload:
```bash
sudo haproxy -c -f /opt/discussly/app/infrastructure_v2/haproxy/haproxy.cfg
sudo varnishd -C -f /opt/discussly/app/infrastructure_v2/varnish/default.vcl > /dev/null
sudo apache2ctl configtest
sudo named-checkconf /opt/discussly/app/infrastructure_v2/bind9/named.conf.options
```
Apply only approved changes, then reload/restart affected services (see §6).

## 4. Telemetry collector install (approval-gated)
```bash
sudo useradd --system --no-create-home --shell /usr/sbin/nologin discussly-telemetry || true
sudo mkdir -p /var/lib/discussly
sudo chown discussly-telemetry:discussly-telemetry /var/lib/discussly
sudo chmod 750 /var/lib/discussly

sudo install -m 750 -o root -g discussly-telemetry /opt/discussly/app/infrastructure_v2/scripts/collect_telemetry.sh /opt/discussly/infrastructure_v2/scripts/collect_telemetry.sh
sudo install -m 644 /opt/discussly/app/infrastructure_v2/systemd/discussly-telemetry.service /etc/systemd/system/discussly-telemetry.service
sudo install -m 644 /opt/discussly/app/infrastructure_v2/systemd/discussly-telemetry.timer /etc/systemd/system/discussly-telemetry.timer

# HAProxy socket access: do NOT grant to discussly app user.
# If HAProxy stats needed in snapshot, grant least-privilege read-only access to discussly-telemetry only (approval required):
# sudo usermod -aG haproxy discussly-telemetry  # only if socket group/perms allow; verify least privilege

sudo systemctl daemon-reload
sudo systemctl enable --now discussly-telemetry.timer
sudo systemctl start discussly-telemetry.service
sudo ls -la /var/lib/discussly/infra-snapshot.json /var/lib/discussly/infra-history.json
```
App config: set `INFRA_SNAPSHOT_PATH=/var/lib/discussly/infra-snapshot.json` and `INFRA_HISTORY_PATH=/var/lib/discussly/infra-history.json` in `/etc/discussly/discussly-app.env`. Keep `INFRA_ALLOW_LIVE_PRIVILEGED` unset/0.

## 5. Application deployment
```bash
cd /opt/discussly/app/discussly
npm ci
npx prisma generate
npm run build

# rolling restart
sudo systemctl restart discussly-app-a
sleep 5
curl -fsS http://127.0.0.1:3101/api/health
sudo systemctl restart discussly-app-b
sleep 5
curl -fsS http://127.0.0.1:3102/api/health
```

## 6. Service reload/restart sequence (only for approved config changes)
Order (careful, validate after each):
```bash
# After config validation and backup
sudo systemctl reload haproxy || sudo systemctl restart haproxy
sudo systemctl restart varnish
sudo systemctl reload apache2
sudo systemctl restart memcached
sudo systemctl restart named
sudo systemctl restart discussly-app-a discussly-app-b
sudo systemctl status haproxy varnish apache2 memcached postgresql named discussly-app-a discussly-app-b --no-pager
```

## 7. Essential smoke tests
```bash
# local
curl -fsS http://127.0.0.1:3101/api/health
curl -fsS http://127.0.0.1:3102/api/health
curl -fsS -k https://localhost/api/health

# DNS/TLS (campus)
dig @10.33.109.75 discussly.test +short
curl -vk --resolve discussly.test:443:10.33.109.75 https://discussly.test/api/health

# app flows (manual/browser, admin account)
# - login/register, create/edit/delete post, reply/like/repost/bookmark
# - search, profile, notifications, DM, block enforcement
# - admin moderation, /admin/infrastructure loads with real/stale/unavailable states
# - no-store on auth/admin/private endpoints; anonymous cache behavior unchanged
```

## 8. Rollback commands
```bash
# App rollback (known-good commit)
cd /opt/discussly/app
git fetch --all
git checkout <KNOWN_GOOD_COMMIT>
cd discussly && npm ci && npx prisma generate && npm run build
sudo systemctl restart discussly-app-a discussly-app-b
curl -fsS http://127.0.0.1:3101/api/health && curl -fsS http://127.0.0.1:3102/api/health

# Config rollback
sudo cp $BK/config_${TS}.tar.gz /tmp/ && sudo tar -xzf /tmp/config_${TS}.tar.gz -C /
sudo systemctl daemon-reload
# reload/restart affected services after validation

# DB rollback: only with approval; restore from custom dump to compatible state (see §1)
```

## 9. Security/ops notes (must confirm before production)
- **Rotate previously exposed credentials** (DB, any secrets ever in git/env/systemd). Do not print secrets. Update `/etc/discussly/discussly-app.env` (root:discussly 0640).
- **Systemd credentials**: use `EnvironmentFile=/etc/discussly/discussly-app.env`; remove plaintext `Environment=` secrets from unit files.
- **HAProxy admin socket**: not accessible by `discussly` app user; collector only if explicitly granted least privilege.
- **UFW/DNS**: remove redundant DNS 53 Anywhere rules only with approval; keep campus ACL. Validate campus DNS after change.
- **BIND9**: recursion/query restrictions per `infrastructure_v2/bind9/named.conf.options`; validate before reload.
- **ModSecurity**: DetectionOnly -> On only after staged regression/approval.
- **Backups**: verify fresh backup + isolated restore before migration; schedule regular backups and periodic restore drill.
- **Tailscale**: owner manually runs `sudo tailscale down` only after independent campus access verification.
