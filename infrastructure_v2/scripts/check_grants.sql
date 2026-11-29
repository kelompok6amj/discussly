-- Check table privileges for app role (role name passed via :role)
SELECT c.relname AS table_name,
       has_table_privilege(:'role', c.oid, 'SELECT') AS can_select,
       has_table_privilege(:'role', c.oid, 'INSERT') AS can_insert,
       has_table_privilege(:'role', c.oid, 'UPDATE') AS can_update,
       has_table_privilege(:'role', c.oid, 'DELETE') AS can_delete
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public' AND c.relkind = 'r'
ORDER BY c.relname;
