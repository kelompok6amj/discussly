# Migration Test Evidence (isolated VPS temp DB)
Date: 2026-11-25
Method: Created temporary DB `discussly_v2_migtest` on VPS (isolated, not production `discussly` DB).
Steps:
1. DROP DATABASE IF EXISTS discussly_v2_migtest; CREATE DATABASE discussly_v2_migtest;
2. Applied V1 baseline schema SQL (generated via `prisma migrate diff --from-empty --to-schema-datamodel schema_v1` from commit 35f33b1).
3. Applied V2 additive migration `prisma/migrations/20261125000000_v2_additive_overhaul/migration.sql`.
4. Verified new columns, tables, indexes, FK.
5. DROP DATABASE IF EXISTS discussly_v2_migtest.

Results:
- V1 apply: RC=0 (CREATE TABLE/INDEX/ALTER TABLE)
- V2 apply: RC=0 (ALTER TABLE Post ADD editedAt,quotePostId; CREATE TABLE Conversation/ConversationParticipant/DirectMessage/ModerationAction; indexes + FKs created)
- Verification:
  - Post columns present: editedAt, quotePostId
  - Tables present: Conversation, ConversationParticipant, DirectMessage, ModerationAction
  - Index present: Notification_userId_read_idx
  - FK present: Post_quotePostId_fkey
- Cleanup: RC=0 (temp DB dropped)

Safety: No production database touched. No data destruction/reset on production.
