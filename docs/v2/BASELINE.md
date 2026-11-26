# Discussly V2 — Baseline

## Identity
- **Project**: Discussly (legacy Threadly)
- **Repository**: https://github.com/kelompok6amj/discussly
- **Baseline branch**: `main`
- **Baseline commit**: `35f33b107f772519b00b03bc01a77f87e98adeae`
- **Baseline commit message**: `feat: initial commit Discussly web platform and complete infrastructure configs`
- **V2 work branch**: `feat/discussly-v2-engineering-overhaul`
- **Local working clone**: `C:\Users\user\AppData\Local\Temp\opencode\discussly-v2`

## Baseline Repository State (observed)
- Single commit on `main`; clean working tree at branch creation.
- Top-level layout: `discussly/` (Next.js app), `infrastructure_configs/`, `LAPORAN_PROYEK_AKHIR_DISCUSSLY.md`, `README.md`.
- Application stack: Next.js 14.2.15, React, TypeScript, Tailwind, Prisma 5.x/client, PostgreSQL datasource, bcryptjs, memjs.
- Prisma models present: User, Session, Post, Like, Repost, Follow, Bookmark, Notification, Report, Block.
- API routes present for auth, posts, replies, likes/reposts/bookmarks, follow, search, notifications, reports, uploads, admin users, health.
- UI pages/components present for auth, feed, post detail, profile, search, notifications, saved, settings, messages placeholder, admin.
- Infra config files present in repo: haproxy, apache, bind9 zone, varnish vcl, memcached, modsecurity, systemd units, backup script.

## Baseline VPS State (observed 2026-11-25, read-only)
- **Host**: `a1-6`, user `a1-6`
- **OS**: Ubuntu 24.04.5 LTS
- **Resources**: 2 vCPU, 7.8GiB RAM, 4.0GiB swap, ~40G disk (26% used on /)
- **Network**: ens160 `10.33.109.75/24` (campus), tailscale0 `100.104.162.20/32` (temporary management)
- **Running services**: apache2, haproxy, varnish, varnishncsa, memcached, named, postgresql@16-main, netdata, ssh, ufw active units present, discussly-app-a/b systemd units, tailscaled.
- **Listeners observed**: 22, 80, 443, 53, 5432 localhost, 8125 localhost; additional ports/services to be confirmed by privileged ss capture.
- **Deployed paths found**: `/opt/discussly/app/.env`, `/opt/threadly/app/.env` (redacted evidence captured). Deployment directories require clean re-capture due pty artifacting.

## Baseline Preservation
- No VPS mutation performed during discovery.
- No DB mutation performed during discovery.
- Evidence captured under `docs/v2/evidence/` with password redaction pass.
- Before any production mutation, create recoverable baseline backup (DB, app config, infra config, uploads) and verify usability; store securely outside git.

## Known Initial Risks (pre-fix)
- Next.js 14.2.15 / dependency security posture not yet audited.
- Session/auth/CSRF/rate-limit/authorization completeness unknown.
- Messages route is placeholder.
- Varnish/WAF ordering and cache isolation need validation.
- ModSecurity mode/exclusions unknown from captured config; CRS blocking transition not validated.
- Infrastructure telemetry may not be genuine/end-to-end.
- Backup restore not yet verified in isolated environment.
- Evidence capture used pty; some files contain control chars and need clean recapture before relying on them.
