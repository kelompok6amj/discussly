#!/bin/bash
# Diagnose DB grants for discussly app role (never prints secrets)
set -euo pipefail
DBUSER=$(sudo -n -u discussly bash -c 'true' 2>/dev/null; getent passwd discussly | cut -d: -f1)
# Extract DB role name from env file without printing the password
ROLE=$(grep -oP 'postgresql://\K[^:]+' /etc/discussly/discussly-app.env | head -1)
echo "db role: $ROLE"

# Tables without SELECT grant for this role
echo "--- tables missing SELECT ---"
sudo -n -u postgres psql -d discussly -t -A -c "
SELECT c.relname
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname='public' AND c.relkind='r'
  AND NOT has_table_privilege('$ROLE', c.oid, 'SELECT')
ORDER BY c.relname;"

echo "--- tables missing INSERT ---"
sudo -n -u postgres psql -d discussly -t -A -c "
SELECT c.relname
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname='public' AND c.relkind='r'
  AND NOT has_table_privilege('$ROLE', c.oid, 'INSERT')
ORDER BY c.relname;"

echo "--- tables missing UPDATE ---"
sudo -n -u postgres psql -d discussly -t -A -c "
SELECT c.relname
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname='public' AND c.relkind='r'
  AND NOT has_table_privilege('$ROLE', c.oid, 'UPDATE')
ORDER BY c.relname;"

echo "--- tables missing DELETE ---"
sudo -n -u postgres psql -d discussly -t -A -c "
SELECT c.relname
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname='public' AND c.relkind='r'
  AND NOT has_table_privilege('$ROLE', c.oid, 'DELETE')
ORDER BY c.relname;"

echo "--- sequences (needed for serial/identity) ---"
sudo -n -u postgres psql -d discussly -t -A -c "
SELECT c.relname
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname='public' AND c.relkind='S'
  AND NOT has_schema_privilege('$ROLE','public') OR (n.nspname='public' AND c.relkind='S' AND NOT has_table_privilege('$ROLE', c.oid, 'USAGE'))
ORDER BY c.relname;"

echo "--- done ---"
