# Synthetic Profiles Seed + Verification Badge Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Seed 12 realistic public-figure profiles (Jokowi 100k followers, etc.) with posts/media/likes, and add a static-allowlist blue verification badge — no schema/API changes.

**Architecture:** Two independent deliverables: (A) frontend badge via static username allowlist in `lib/verified.ts` + small `VerifiedBadge` component wired into PostCard/profile/search; (B) idempotent Node seed script run on the VPS that bulk-inserts filler users + follows via Prisma `createMany` batches, with media files SCP'd directly into `/opt/discussly/uploads` (no POST upload endpoint exists).

**Tech Stack:** Next.js 15 / React 18, lucide-react (installed), vitest, Prisma `createMany` on PostgreSQL, existing deploy scripts (`stage_threads.sh` pattern).

**Spec:** `docs/superpowers/specs/2026-11-29-synthetic-profiles-design.md`

## Global Constraints

- No schema changes, no API route changes, no new dependencies.
- All colors via existing CSS tokens; badge blue = existing accent token (`#3B82F6` dark / `#2563EB` light).
- Idempotent: seed script safe to re-run (`skipDuplicates`), rollback script provided.
- Seed must not modify rows of the 6 existing real users or their content.
- Follower count shown on profile must equal real `Follow` row count — no fabricated numbers.
- Secrets: filler password hash is one shared bcrypt hash of random value never printed/committed.
- VIP media files are seed-picsum JPEGs placed in `/opt/discussly/uploads/`, owned by `discussly:discussly`.

## Review Focus

1. **Re-run idempotency** — running seed twice must not duplicate follows/posts or error; test asserts `skipDuplicates` usage and unique username generation.
2. **Follower-count integrity** — profile shows DB `count()`; plan pins filler→follow math so 100k display = 100k rows; test asserts distribution sums to targets.
3. **Missing media file** — `mediaUrl` pointing at absent file must render 404 icon, not broken UI; PostCard already handles broken img; test asserts seed only references filenames the asset task verified as present.
4. **Badge absence** — non-allowlisted usernames (e.g. `tyu`, filler accounts) must show no badge; vitest asserts `isVerified('tyu') === false`.
5. **Real-user safety** — seed never updates/deletes existing users; script only `createMany` + VIP upsert by username whitelist; rollback deletes only seeded IDs.

---

### Task 1: Verified badge (allowlist + component + wiring)

**Files:**
- Create: `discussly/lib/verified.ts`
- Create: `discussly/components/VerifiedBadge.tsx`
- Modify: `discussly/components/PostCard.tsx` (display-name link block ~line 139)
- Modify: `discussly/app/u/[username]/page.tsx` (display-name header)
- Modify: `discussly/app/search/page.tsx` (user result rows, if displayName rendered there)
- Test: `discussly/tests/verified.test.ts` (follow existing vitest layout under `discussly/tests/`)

**Interfaces:**
- Consumes: nothing new; lucide-react `BadgeCheck` icon.
- Produces: `isVerified(username: string | null | undefined): boolean` from `lib/verified.ts`; `VerifiedBadge({ className?: string })` component (14×14 icon, accent token color, `aria-label="Terverifikasi"`).

- [ ] **Step 1: Write failing test** — `tests/verified.test.ts`: asserts `isVerified('jokowi')` true, `'prabowo'` true, `'tyu'` false, `null`/`undefined`/`''` false, case-insensitive (`'Jokowi'` true).
- [ ] **Step 2: Run** `npm test` — expect FAIL (module not found).
- [ ] **Step 3: Implement** `lib/verified.ts` exporting `VERIFIED_USERNAMES: string[]` (jokowi, prabowo, gibran, puan, ahok, ridwankamil, ganjar, anies) and `isVerified()` (lowercase compare). Implement `VerifiedBadge.tsx` per Produces above.
- [ ] **Step 4: Wire badge** into the three render sites next to `displayName || username` links (PostCard line 139 block, profile header, search users rows).
- [ ] **Step 5: Run** `npm test`, `npm run typecheck` — expect PASS.
- [ ] **Step 6: Commit** `feat(ui): verification badge via static allowlist`.

### Task 2: Seed media assets

**Files:**
- Create: `infrastructure_v2/scripts/fetch_seed_media.ps1` (local: downloads 5 picsum JPEGs to `$TEMP/discussly_seed_media/`)
- Create: `infrastructure_v2/scripts/push_seed_media.sh` (VPS: mkdir uploads dir if missing, copy files, chown discussly:discussly, verify `file` type is JPEG)

**Interfaces:**
- Consumes: VPS SSH alias `a1-6@100.104.162.20`, sudo NOPASSWD.
- Produces: files `/opt/discussly/uploads/seed_jokowi_1.jpg`, `seed_jokowi_2.jpg`, `seed_prabowo_1.jpg`, `seed_ahok_1.jpg`, `seed_rk_1.jpg` — exact names Task 3 references.

- [ ] **Step 1: Run fetch script locally** — expect 5 files >10KB each.
- [ ] **Step 2: Run push script** — expect `file` output `JPEG image data` for all 5 on VPS.

### Task 3: Seed script + rollback

**Files:**
- Create: `infrastructure_v2/scripts/seed_profiles.js`
- Create: `infrastructure_v2/scripts/rollback_seed.js`
- Create: `infrastructure_v2/scripts/run_seed.sh` (VPS wrapper: sources `/etc/discussly/discussly-app.env`, runs as `discussly` with `DATABASE_URL`)
- Test: distribution math test in `discussly/tests/seed_distribution.test.ts` (imports pure helper)

**Interfaces:**
- Consumes: `@prisma/client`, `bcryptjs` (installed). Upload filenames from Task 2.
- Produces: VIP users exactly: `jokowi`(100000), `prabowo`(65000), `gibran`(45000), `puan`(30000), `ahok`(25000), `ridwankamil`(20000), `ganjar`(15000), `anies`(12000), `bu_sari_dosen`(3000), `bem_km_ft`(2500), `raka_mahasiswa`(1200), `alumni_2019`(800). Filler users ~119,700 (drawn down from VIP target sums), posts 36 VIP + ~24 filler, likes ~600, replies ~30, follows summing exactly to each VIP target.

- [ ] **Step 1: Write failing distribution test** — pure function `buildFollowPlan(targets: Record<string, number>): { fillerCount: number; perFiller: Record<string, string[]> }` in `infrastructure_v2/scripts/seed_plan.ts`-equivalent JS (test imports it); asserts jokowi plan sums to 100000 and every filler follows 2–5 VIPs.
- [ ] **Step 2: Run** `npm test` — FAIL.
- [ ] **Step 3: Implement** `seed_plan.js` helper + `seed_profiles.js`: phase 1 upsert 12 VIPs (passwordHash = shared random hash, role user, bios in Indonesian, avatar null); phase 2 `createMany` fillers batches of 5000 (username `synth_<6-digit>`, displayName from name pool + suffix); phase 3 `createMany` Follow from plan (`skipDuplicates`); phase 4 upsert 36 VIP posts (3–5 each, Indonesian content, 5 with `mediaUrl: '/api/uploads/seed_*.jpg'`, staggered `createdAt` over past 30 days); phase 5 likes/replies `createMany skipDuplicates` from seeded users; each phase logs counts. Rollback script deletes follows/posts/likes from seeded usernames then the users.
- [ ] **Step 4: Run** `npm test` — PASS; `npm run typecheck` — PASS.
- [ ] **Step 5: Commit** `feat(seed): synthetic profile seeder with distribution planner`.

### Task 4: Run seed on VPS + verify

**Files:** none new beyond Task 2/3 scripts (uploaded via scp).

**Interfaces:** Consumes Tasks 2+3 artifacts. Produces: DB state with targets above.

- [ ] **Step 1: scp** `seed_plan.js seed_profiles.js rollback_seed.js run_seed.sh` to VPS `/tmp/`.
- [ ] **Step 2: Run** `run_seed.sh` — expect final log `FOLLOWS=350000±` per-plan exact sums, no errors, < 10 min.
- [ ] **Step 3: Verify via psql** — counts per VIP `SELECT count(*) FROM "Follow" WHERE "followingId" = (SELECT id FROM "User" WHERE username='jokowi')` = 100000; all 12 profiles present; `SELECT count(*) FROM "User"` ≈ 119,718+12+6.
- [ ] **Step 4: Verify via API** — `curl https://discussly.test/u/jokowi` 200 and contains `100` + follower markup; `/api/posts` still 200.
- [ ] **Step 5: Re-run seed once** — expect idempotent (same counts, no error).

### Task 5: Deploy badge + whole-verify

**Files:** none new; uses existing `stage_threads.sh`/`deploy_threads.sh` pattern (repointed at merge commit).

- [ ] **Step 1: Merge Task 1+3 branches** PR → integration branch → `main` (owner-approved flow).
- [ ] **Step 2: Stage+build on VPS** via tarball upload (VPS cannot reach npm).
- [ ] **Step 3: Deploy rolling** restart app-a/app-b, health 200 both.
- [ ] **Step 4: E2E verify** — badge HTML present on `/u/jokowi` chunk, absent for `/u/tyu`; all 8 pages 200; `/api/admin/moderation` 200; DB counts unchanged from Task 4.
- [ ] **Step 5: Final report** to owner with numbers + screenshots URLs checked.
