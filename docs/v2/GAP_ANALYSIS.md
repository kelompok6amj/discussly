# Discussly V2 — Gap Analysis (Initial)

Status: initial, evidence-backed where observed; items marked `TBD/VERIFY` require deeper inspection or runtime tests.

## P0 Gaps (Mandatory)

### Security / Correctness
- **Auth hardening**: verify password hashing params, session expiration/revocation, CSRF protections, rate limiting, account enumeration, secure cookies, authz on all mutations. `VERIFY`
- **Input/upload validation**: file type/size/content validation, safe serving, path traversal protection. `VERIFY`
- **Secret hygiene**: `.env` exists in repo path listing (`discussly/.env`) - confirm not committed secrets; audit history. `VERIFY`
- **Dependency vulnerabilities**: Next 14.2.15 and lockfile audit required.
- **Admin authorization**: server-side checks, audit trail, no hardcoded creds.
- **Cache isolation**: Varnish must not cache authenticated/private/personalized responses; prevent cross-user leakage.
- **WAF**: ModSecurity mode/CRS status unknown; DetectionOnly->blocking requires regression tests and approval.

### Reliability / Infrastructure
- **HAProxy health/failover**: app-aware health checks, recovery, timeout tuning, stats exposure, reload safety; evidence needed.
- **Apache/ModSecurity integration**: confirm listener bindings, vhost separation, WAF placement relative to Varnish.
- **Varnish policy**: explicit HIT/MISS/PASS/BYPASS rules, TTLs, invalidation, grace.
- **Memcached**: namespaced keys, bounded TTL, invalidation, graceful degradation, loopback-only binding.
- **Postgres/Prisma**: migration safety, indexes, query plans, connection limits, transaction correctness.
- **Systemd**: restart policies, readiness, resource limits, non-root where possible, env file perms.
- **UFW/network exposure**: confirm only intended ports public; internal services loopback-only; IPv6 parity.
- **Backups/restore**: backup script exists; isolated restore verification missing.
- **Tailscale independence**: audit app/config/DNS for 100.104.162.20 dependency.

## P1 Gaps (Major Deliverables)

### Application
- **Messaging**: placeholder only; needs real 1:1 DM model/API/UI/auth/rate limit/pagination/unread. Best-effort; defer cleanly if unsafe/incomplete.
- **Feed/discovery**: cursor pagination, deterministic ordering, Following/For You correctness, trending/recommendations transparency.
- **Threads**: edit/delete own, quote repost, share/copy link, draft persistence, image preview/limits.
- **Profiles/social**: avatar/banner/bio/website validation, tabs, block consistency across surfaces.
- **Search**: username/display/content/hashtags, debounce, pagination, Postgres indexes.
- **Notifications**: unread counter, mark all read, deep navigation, message notifications if DM shipped.
- **Moderation/admin**: report queue/resolution, suspend enforcement, audit trail, real stats.

### UI/UX
- Distinct Discussly design system, cohesive light/dark themes, accessible focus/contrast/reduced motion.
- Responsive layouts across all required screens including admin/infrastructure.
- No dead controls; meaningful loading/empty/error states.

### Infrastructure Command Center (flagship)
- `/admin/infrastructure` missing. Needs real telemetry, least-privilege collection, admin-only read-only access, staleness/unavailable states, no mock metrics.
- Panels: overview, architecture, LB, cache, security, reliability/backup.

### Observability / Ops
- Netdata exposure/auth/integration review.
- Lightweight telemetry collector/adapter with allowlisted sources, bounded timeouts, caching.
- CI checks, deployment scripts, smoke tests, rollback runbook.

## P2 Gaps (Optional)
- Advanced social features, richer analytics, nonessential personalization/visual polish.

## Initial Priority Order
1. Baseline preservation, clean evidence recapture, repo/app audit.
2. Critical security fixes (authz, auth, CSRF, validation, secrets, deps).
3. Core feature correctness and data integrity.
4. Infra hardening/config validation (HAProxy/Varnish/Memcached/ModSec/Apache/UFW/systemd).
5. Command Center with real telemetry.
6. UI/UX overhaul.
7. DM best-effort if stable.
8. Tests/benchmarks/docs/release gates.
