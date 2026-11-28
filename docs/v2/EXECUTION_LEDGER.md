# Discussly V2 Execution Ledger

## Mission
- **Status**: In progress (Phase 0 complete baseline capture, moving to implementation)
- **Directive**: DISCUSSLY V2 — MASTER ENGINEERING EXECUTION DIRECTIVE
- **Started**: 2026-11-25 (local session)
- **Branch**: `feat/discussly-v2-engineering-overhaul`
- **Baseline commit**: `35f33b107f772519b00b03bc01a77f87e98adeae` (`main`, initial Discussly commit)
- **Release candidate commit**: TBD

## Constraints / Guardrails
- Preserve Arkha V1 baseline and git history; no force-push; no direct default-branch changes.
- No DB destruction/reset; no data deletion without authorization.
- No mock functionality/telemetry in production paths.
- No Tailscale dependency in app/runtime; do not autonomously disconnect Tailscale.
- Campus VPS (a1-6, 10.33.109.75, Ubuntu 24.04.5 LTS, 2 vCPU, 7.8GiB, 40GB) - minimize load; no unbounded load tests.
- Stop only for genuine blockers, destructive ops, security-sensitive production changes, or final production deployment approval.

## Phase Tracker
| Phase | Status | Notes | Evidence |
|---|---|---|---|
| 0 Discovery & Baseline | DONE (initial) | Repo mapped, branch created, VPS read-only baseline/configs captured, Phase 0 docs created; some evidence needs clean recapture due pty artifacts | `docs/v2/BASELINE.md`, `docs/v2/DISCOVERY.md`, `docs/v2/GAP_ANALYSIS.md`, `docs/v2/evidence/` |
| 1 Application overhaul | IN PROGRESS (major sprint) | Feed cursor/infinite scroll, quote repost, edit UI, bookmark, search/explore+hashtags+trending, notifications mark-read/unread, profile banner/avatar/tabs/followers/following/block, DM unread/polish, settings sessions, admin stats/reports/users/posts/audit | build pass, tsc clean |
| 2 Design system/UI/UX | IN PROGRESS | New token system, layout shell, Sidebar/BottomNav, PostCard/Composer, major pages restyled; more polish needed | visual consistency pass pending |
| 2 Design system/UI/UX | IN PROGRESS | Threads-style redesign on `feat/threads-redesign`: monochrome dark/light tokens, icon rail sidebar, composer modal, bottom nav prominent compose, PostCard restyle + thread lines on detail; full build verified | `docs/superpowers/specs/2026-11-28-threads-redesign-design.md` |
| 2 Design system/UI/UX | IN PROGRESS | New token system, layout shell, Sidebar/BottomNav, PostCard/Composer, major pages restyled; more polish needed | visual consistency pass pending |
| 3 Infrastructure overhaul | ARTIFACTS PREPARED | `infrastructure_v2/` configs/scripts exist; not deployed; functional integration validation pending | repo artifacts |
| 4 Infrastructure Command Center | IN PROGRESS | Real read-only telemetry endpoint/UI exists; needs collector hardening, topology interactivity, history/explicit staleness coverage | `/admin/infrastructure` |
| 5 Testing & validation | IN PROGRESS | Vitest 8 passing baseline; build/typecheck pass; feature tests still insufficient for release | `npm run build`, `vitest run` |
| 6 Deployment engineering | PENDING |  |  |
| 7 Documentation/academic delivery | PENDING |  |  |
| 8 Release gates | PENDING |  |  |
| 9 Production release | BLOCKED ON APPROVAL | Requires explicit owner approval + critical gates pass |  |
| 10 Tailscale closure readiness | PENDING | Manual `sudo tailscale down` by owner only |  |

## Workstreams
| ID | Workstream | Priority | Status | Owner | Notes |
|---|---|---|---|---|---|
| W0.1 | Repo/VPS baseline capture | P0 | DONE | agent | SSH verified; configs captured; secrets redacted in evidence |
| W0.2 | Phase 0 docs | P0 | IN PROGRESS | agent | BASELINE/DISCOVERY/GAP_ANALYSIS being written |
| W1.1 | App architecture/security audit fixes | P0 | PENDING | agent | Auth, CSRF, rate limit, validation, dependency audit |
| W1.2 | Core social features completion | P0/P1 | PENDING | agent | Edit/delete, quote repost, pagination, search, notifications |
| W1.3 | Direct Messages | P1 best-effort | PENDING | agent | Defer explicitly if quality/safety gates not met |
| W1.4 | Admin/moderation/audit | P1 | PENDING | agent |  |
| W2.1 | Discussly design system & UI overhaul | P1 | PENDING | agent |  |
| W3.1 | HAProxy/Apache/Varnish hardening | P0 | PENDING | agent |  |
| W3.2 | Memcached/Postgres/systemd/UFW hardening | P0 | PENDING | agent |  |
| W3.3 | ModSecurity CRS transition | P0 | PENDING | agent | DetectionOnly -> blocking only after regression/approval |
| W3.4 | BIND9/TLS/Netdata/backup | P0/P1 | PENDING | agent |  |
| W4.1 | Infrastructure Command Center | P1 flagship | PENDING | agent | Real telemetry only; read-only; admin authz |
| W5.1 | Tests/benchmarks/evidence | P0/P1 | PENDING | agent |  |
| W6.1 | CI/scripts/deploy/rollback | P1 | PENDING | agent |  |
| W7.1 | V2 docs/report/demo runbook | P1 | PENDING | agent |  |

## Decisions
- 2026-11-25: Direct Messages treated as P1 best-effort; defer explicitly if not meeting functionality/auth/security/UI/tests standards. No scope reduction of full V2 mission.
- 2026-11-25: Work from local clone at `C:\Users\user\AppData\Local\Temp\opencode\discussly-v2`; use VPS for read-only discovery/evidence and later authorized deployment gates only.
- 2026-11-25: Evidence with secrets redacted before commit; raw sensitive backups/env never committed.

## Blockers
- None currently blocking Phase 0/1 local work. Production deployment approval and Tailscale disconnect remain owner-gated.

## Evidence Index
- `docs/v2/evidence/baseline_vps_discovery.txt` - redacted VPS baseline command capture.
- `docs/v2/evidence/vps-configs/` - captured VPS config files (pty artifacts present; review/redact before commit).
- `docs/v2/BASELINE.md`
- `docs/v2/DISCOVERY.md`
- `docs/v2/GAP_ANALYSIS.md`

## Sprint: Product Maturity & Infrastructure Intelligence (2026-11-26)
- Block enforcement: centralized lib/visibility.ts; enforced in feed/search/post detail/profile/notifications and like/repost/reply/bookmark/follow mutations; quote-post sanitization.
- Search: load-more pagination UI, cursor support preserved; blocked/suspended filtering.
- Profile: reposts tab API+UI, blocked-profile 404 enforcement.
- DM: message history cursor pagination API + Load older UI.
- Command Center: snapshot/history file support in API, freshness/source/stale indicators, interactive topology detail panel, simple SVG trend sparklines; collector script + systemd service/timer artifacts in infrastructure_v2/.
- Tests: +visibility unit tests (total 10 passing). Build/typecheck pass.
- Remaining: fuller admin search/filter, dedicated followers/following pages, notification type filters/settings, comprehensive a11y audit, broader integration/E2E tests, approval-gated VPS collector install + live validation.

## Final Delivery Sprint (2026-11-26)
- CPU label fixed: UI/API/collector now report sampled CPU usage (/proc/stat delta) with explicit sampled/load-estimate fallback; no misleading CPU% label.
- HAProxy socket hardening: live HAProxy/varnishstat collection in app gated behind INFRA_ALLOW_LIVE_PRIVILEGED=1 (default off); deployment package requires app user have no HAProxy admin socket access.
- Validation: tsc clean, build pass, vitest 10/10 pass, app health smoke start pass (/api/health 200). Prisma schema valid. Migration SQL additive (no DROP/TRUNCATE/DELETE). Bash syntax check pass for infra scripts.
- Security pass: no tracked secrets found; env ignored; admin routes authz checked; upload magic-byte/size/path checks confirmed; Varnish private-cache bypass rules confirmed; session cookie name matches VCL. Prior exposed creds require coordinated rotation (approval-gated).
- Delivery: deployment package created at docs/v2/DEPLOYMENT_PACKAGE.md. VPS SSH not accessible from this environment (permission denied); isolated migration execution on VPS and live infra syntax/runtime validation remain approval-gated/remote.
- Verdict: READY_FOR_CONTROLLED_DEPLOYMENT pending consolidated owner approval.
