#!/bin/bash
# Grant missing privileges on 4 tables to discussly_app (additive fix, no data change)
set -euo pipefail
sudo -n -u postgres psql -d discussly -v ON_ERROR_STOP=1 -c "
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE \"Conversation\", \"ConversationParticipant\", \"DirectMessage\", \"ModerationAction\" TO discussly_app;"
echo "--- verify: tables still missing any privilege ---"
sudo -n -u postgres psql -d discussly -t -A -c "
SELECT c.relname || ' sel=' || has_table_privilege('discussly_app', c.oid, 'SELECT')
       || ' ins=' || has_table_privilege('discussly_app', c.oid, 'INSERT')
       || ' upd=' || has_table_privilege('discussly_app', c.oid, 'UPDATE')
       || ' del=' || has_table_privilege('discussly_app', c.oid, 'DELETE')
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname='public' AND c.relkind='r'
ORDER BY c.relname;"
