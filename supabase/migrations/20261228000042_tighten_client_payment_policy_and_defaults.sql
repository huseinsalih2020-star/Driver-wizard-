-- Separate SELECT from client payment write policies and harden defaults.
-- Applied to the linked Supabase project as migration 20261228000042.

drop policy if exists client_payments_write on public.client_payments;

create policy client_payments_insert on public.client_payments
for insert to authenticated
with check ((select private.team_role()) = any (array['owner'::text, 'editor'::text]));

create policy client_payments_update on public.client_payments
for update to authenticated
using ((select private.team_role()) = any (array['owner'::text, 'editor'::text]))
with check ((select private.team_role()) = any (array['owner'::text, 'editor'::text]));

create policy client_payments_delete on public.client_payments
for delete to authenticated
using ((select private.team_role()) = any (array['owner'::text, 'editor'::text]));

alter default privileges for role postgres in schema public
  revoke all privileges on tables from anon;
alter default privileges for role postgres in schema public
  revoke truncate, references, trigger on tables from authenticated;
alter default privileges for role postgres in schema public
  revoke all privileges on sequences from anon;
alter default privileges for role postgres in schema public
  revoke update on sequences from authenticated;
