-- Driver-wizard: driver portal database preflight
-- READ ONLY. Run in Supabase SQL Editor before any migration.
-- This script does not create/alter/drop objects and does not read user records.

-- 1) Required objects and RLS state
SELECT n.nspname AS schema_name, c.relname AS object_name,
       c.relrowsecurity AS rls_enabled,
       c.relforcerowsecurity AS force_rls
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE (n.nspname = 'public' AND c.relname IN
       ('team_members','drivers','expense_items','ledger','shipments','clients'))
   OR (n.nspname = 'private' AND c.relname IN ('team_role','my_driver'))
ORDER BY 1,2;

-- 2) Function definitions needed to bind the authenticated user to a driver
SELECT p.oid::regprocedure::text AS function_name,
       pg_get_functiondef(p.oid) AS definition
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE (n.nspname = 'private' AND p.proname IN ('team_role','my_driver'))
   OR (n.nspname = 'public' AND p.proname IN
       ('app_create_user','app_set_password','app_delete_user'))
ORDER BY 1;

-- 3) Existing policies. Keep the full USING and WITH CHECK expressions.
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN
      ('team_members','drivers','expense_items','ledger','shipments','clients')
ORDER BY tablename, policyname;

-- 4) Relevant columns and types
SELECT table_name, ordinal_position, column_name, data_type,
       is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('team_members','drivers','expense_items','ledger')
ORDER BY table_name, ordinal_position;

-- 5) Constraints that may restrict roles, ledger kinds, or movement values
SELECT conrelid::regclass AS table_name, conname,
       pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid IN (
  to_regclass('public.team_members'),
  to_regclass('public.drivers'),
  to_regclass('public.expense_items'),
  to_regclass('public.ledger')
)
ORDER BY 1,2;

-- 6) Grants relevant to authenticated access (does not expose credentials)
SELECT table_name, privilege_type, grantee
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND grantee IN ('authenticated','anon')
  AND table_name IN
      ('team_members','drivers','expense_items','ledger','shipments','clients')
ORDER BY table_name, grantee, privilege_type;

-- STOP:
-- Do not apply a migration until the function definitions, policies,
-- constraints, and grants above have been reviewed together.
