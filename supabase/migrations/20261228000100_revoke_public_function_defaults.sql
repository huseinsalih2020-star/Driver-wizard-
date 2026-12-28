-- Require explicit grants for new public RPC functions.
-- Applied to the linked Supabase project as migration 20261228000100.

alter default privileges for role postgres
  revoke execute on functions from public;
alter default privileges for role postgres in schema public
  revoke execute on functions from anon, authenticated;
