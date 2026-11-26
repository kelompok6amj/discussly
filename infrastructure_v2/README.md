# Discussly V2 Infrastructure Remediation Artifacts

These files are **version-controlled remediation artifacts** prepared from VPS discovery (2026-11-25). They are intended for review, isolated validation, and approval-gated deployment. **Do not apply to production without owner approval and rollback plan.**

## Observed baseline (sanitized)
- Host: `a1-6`, Ubuntu 24.04.5 LTS, 2 vCPU, 7.8GiB RAM, 40G disk (~26% used)
- Services active: haproxy, apache2, varnish, memcached, postgresql, named, netdata, ufw, tailscaled, discussly-app-a/b
- Edge: HAProxy :80/:443 -> Varnish :6081 -> HAProxy internal :8080 -> Apache :8081/:8082 -> Next :3101/:3102
- TLS: `/etc/ssl/discussly/discussly.pem`, self-signed discussly.test, expires 2027-11-25
- ModSecurity: `DetectionOnly` on discussly-a/b vhosts
- UFW: active; DNS 53 allowed from Anywhere (redundant/risky) in addition to 10.33.0.0/16; SSH/HTTP/HTTPS allowed
- Memcached: 127.0.0.1:11211, 128MB, duplicate `-l` line
- BIND9: recursion yes, allow-query any, forwarders 8.8.8.8/1.1.1.1
- Netdata: bound to 127.0.0.1:19999 (ss confirmed)
- Backups: `/opt/discussly-deployment/backup.sh` exists; no root crontab; no isolated restore evidence
- Systemd: app services contain DB credentials in `Environment=` lines (secrets exposure risk)

## Artifacts
- `haproxy/haproxy.cfg` - hardened edge/internal HAProxy config
- `apache/discussly-a.conf`, `apache/discussly-b.conf` - hardened Apache vhosts
- `varnish/default.vcl` - cache policy hardening
- `memcached/memcached.conf` - binding/limits
- `bind9/named.conf.options` - recursion/query restrictions
- `systemd/discussly-app-a.service`, `systemd/discussly-app-b.service` - EnvironmentFile-based units
- `systemd/discussly-app.env.example` - env file template (no secrets)
- `modsecurity/ACTIVATION_PLAN.md` - DetectionOnly->On regression/approval plan
- `netdata/netdata.conf.snippet` - bind/restrict snippet
- `scripts/backup_discussly.sh` - backup script
- `scripts/restore_verify.sh` - isolated restore verification
- `scripts/deploy_v2.sh`, `scripts/rollback_v2.sh` - deployment/rollback templates
- `VALIDATION_PLAN.md` - infra validation/benchmark plan

## Deployment gate
All production mutations require: explicit owner approval, backup freshness check, isolated validation, rollback readiness, and post-deploy verification.
## Telemetry collector (approval-gated)
- `scripts/collect_telemetry.sh` - allowlisted read-only snapshot collector, writes atomic JSON + bounded history; samples CPU via `/proc/stat` delta (falls back to load estimate).
- `systemd/discussly-telemetry.service` / `discussly-telemetry.timer` - 60s schedule, unprivileged `discussly-telemetry` user, strict systemd hardening.
- App reads `INFRA_SNAPSHOT_PATH` / `INFRA_HISTORY_PATH` if present; falls back to live best-effort collection.
- **Security**: app process must NOT have access to privileged HAProxy admin socket (`/run/haproxy/admin.sock`). Live HAProxy/varnishstat collection in app is disabled by default; enable only with `INFRA_ALLOW_LIVE_PRIVILEGED=1` in controlled environments. Preferred production path: collector snapshot.

