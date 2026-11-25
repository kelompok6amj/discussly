# Discussly V2 — Discovery

## Scope
Phase 0 read-only discovery of repository and authorized VPS (`a1-6@100.104.162.20`, temporary Tailscale management IP). No production mutation performed.

## Repository Discovery

### Git / History
- Remote: `https://github.com/kelompok6amj/discussly.git`
- Default branch: `main` (HEAD)
- Baseline SHA: `35f33b107f772519b00b03bc01a77f87e98adeae`
- History: single initial commit; contributor attribution to be preserved.
- Working tree: clean at discovery; V2 work on `feat/discussly-v2-engineering-overhaul`.

### Application Layout
- `discussly/app/` - Next.js App Router pages and API routes.
- `discussly/components/` - Sidebar, BottomNav, PostCard, PostComposer.
- `discussly/lib/` - auth, db, cache modules.
- `discussly/prisma/` - schema.prisma, migrations TBD.
- `discussly/scripts/` - seed.js.
- `infrastructure_configs/` - haproxy.cfg, apache vhosts, bind zone, varnish vcl, memcached conf, modsecurity conf, systemd units, backup.sh.

### Observed App Surface (from file map)
- Auth: register/login/logout/me.
- Posts: create/list/detail/reply/like/repost/bookmark/upload.
- Social: follow, profile, search, notifications.
- Admin: users endpoint/page.
- Reports endpoint.
- Messages page exists as placeholder.
- Health endpoint exists.

### Prisma Schema (observed)
- Models: User, Session, Post, Like, Repost, Follow, Bookmark, Notification, Report, Block.
- Gaps to evaluate: DM/conversation/message models, quote repost, post edit metadata, password change/session revocation fields, moderation/audit logs, notification types for messages, indexes for search/pagination/feed, report resolution fields.

### Dependency Snapshot
- next 14.2.15, react ^18, prisma ^5.22.0, @prisma/client ^5.22.0, bcryptjs, memjs, lucide-react, tailwindcss.
- No test framework/scripts obvious from package.json snapshot; CI workflows not yet inspected.

## VPS Discovery (read-only)

### System
- Ubuntu 24.04.5 LTS, hostname a1-6, 2 vCPU, 7.8GiB RAM, 4GiB swap, 40G disk.
- Uptime ~1 week+ at capture.
- Campus IP 10.33.109.75/24; Tailscale 100.104.162.20/32 present.

### Services (running)
- apache2, haproxy, varnish, varnishncsa, memcached, named, postgresql@16-main, netdata, ssh, systemd-networkd/resolved, tailscaled, discussly-app-a.service, discussly-app-b.service.

### Network listeners (initial capture)
- Public: 0.0.0.0:22, 0.0.0.0:80, 0.0.0.0:443.
- DNS: 53 on loopback/ens160/tailscale as observed.
- Local: 127.0.0.1:5432, 127.0.0.1:8125, 127.0.0.1:953.
- Full privileged listener/process map requires clean recapture.

### Configs Captured
Saved under `docs/v2/evidence/vps-configs/` (redaction pass applied for known password):
- haproxy.cfg, apache ports/vhosts, varnish default.vcl, memcached.conf.
- bind named.conf.options/local, db.discussly.test.
- netdata.conf, systemd discussly-app-a/b.service.
- ufw user.rules/user6.rules.
- modsecurity.conf, apache security2.conf, backup script/cron locations, cert metadata, postgres metadata, deployed dir/env redacted.

### Key Observations / Risks
- HAProxy binds 443 with cert `/etc/ssl/discussly/discussly.pem`; TLS details need validation.
- Varnish present; cache policy and auth/private-response bypass must be verified.
- ModSecurity present; engine mode and CRS behavior unknown until clean read.
- Two app instances (a/b) exist as systemd services; ports and health checks need confirmation.
- Netdata running; exposure and auth must be verified.
- UFW rules captured but require careful interpretation before change.
- Backup script exists; restore verification not yet performed.
- Deployed app paths include legacy `/opt/threadly/app` and `/opt/discussly/app`; provenance/active path must be confirmed.

## Evidence
- `docs/v2/evidence/baseline_vps_discovery.txt`
- `docs/v2/evidence/vps-configs/*`
- Command outputs redacted where password appeared; pty artifacts present in some captures - clean recapture required for high-confidence citations.
