# Synthetic Profiles Seed + Verification Badge — Design Doc

**Date:** 2026-11-29
**Status:** Approved by owner in conversation (paket "Realistis", badge allowlist, media picsum).

## Intent

Make the Discussly feed look alive and realistic for campus demo: public-figure profiles with large follower counts, media posts, and blue verification badges — without touching schema or APIs.

## Goals

- 12 synthetic profiles with real-feeling Indonesian content (Jokowi 100k followers down to micro accounts 800).
- Follower counts on profile are real DB counts (Follow rows), not fabricated numbers.
- Blue verification badge (allowlist-based, visually consistent with Threads redesign tokens).
- Idempotent seed, explicit rollback, zero impact on the 6 existing real users.

## Non-goals / Anti-goals

- No login for synthetic accounts; no live-updating numbers; no schema/API changes; no new deps.
- Anti-goal: all profiles having identical inflated numbers (bot-feel).

## Approaches considered

1. **Allowlist badge + real Follow rows (chosen)** — counts are honest DB counts; badge is one static array, trivially removable.
2. Fabricated follower display number (rejected: dishonest, inconsistent with search/user cards).
3. Schema `isVerified` column (rejected: violates no-schema-change constraint set at redesign start).

## Constraints

- No new dependencies; colors via existing CSS tokens; dark/light support.
- VPS 2 cores / 8 GB RAM; seed runtime budget < 10 min.
- No POST upload endpoint exists — media must be placed directly into `/opt/discussly/uploads`.

## Data plan (final numbers)

| Profile | Username | Followers | Posts | Media |
|---|---|---|---|---|
| Jokowi | jokowi | 100000 | 5 | 2 |
| Prabowo | prabowo | 65000 | 4 | 1 |
| Gibran | gibran | 45000 | 4 | 1 |
| Puan | puan | 30000 | 3 | 0 |
| Ahok | ahok | 25000 | 3 | 1 |
| Ridwan Kamil | ridwankamil | 20000 | 3 | 1 |
| Ganjar | ganjar | 15000 | 3 | 0 |
| Anies | anies | 12000 | 3 | 0 |
| Bu Sari (dosen) | bu_sari_dosen | 3000 | 3 | 0 |
| BEM KM FT | bem_km_ft | 2500 | 3 | 0 |
| Raka (mahasiswa) | raka_mahasiswa | 1200 | 2 | 0 |
| Alumni 2019 | alumni_2019 | 800 | 2 | 0 |

- Filler accounts ~119,700 (synth_<digits>), each follows 2–5 VIPs; plan sums exactly to targets.
- ~600 likes, ~30 replies (inter-VIP + filler) so threads look alive.
- VIP bios in Indonesian; createdAt staggered over past 30 days.

## Badge

- `lib/verified.ts`: `VERIFIED_USERNAMES` = jokowi, prabowo, gibran, puan, ahok, ridwankamil, ganjar, anies (micro accounts unverified).
- `VerifiedBadge` = lucide `BadgeCheck`, accent token color, 14px, `aria-label="Terverifikasi"`.
- Wired into PostCard, profile header, search user rows.

## Rollback

`rollback_seed.js`: delete Follows/Posts/Likes/Replies authored by or targeting seeded usernames, then the users. Single command, no real-user rows touched.

## Verification

- psql counts per VIP == targets; profile page shows matching number.
- Badge present for jokowi, absent for tyu.
- Seed re-run idempotent; all 8 pages + admin endpoints still 200.
