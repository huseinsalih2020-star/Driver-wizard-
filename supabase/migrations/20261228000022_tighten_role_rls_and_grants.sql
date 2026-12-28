-- Restrict driver access to the dedicated ledger-entry portal.
-- Applied to the linked Supabase project as migration 20261228000022.

drop policy if exists driver_restrict_delete on public.drivers;
drop policy if exists driver_restrict_insert on public.drivers;
drop policy if exists driver_restrict_select on public.drivers;
drop policy if exists driver_restrict_update on public.drivers;

drop policy if exists expense_driver_restrict_delete on public.expense_items;
drop policy if exists expense_driver_restrict_insert on public.expense_items;
drop policy if exists expense_driver_restrict_update on public.expense_items;

drop policy if exists ledger_driver_restrict_delete on public.ledger;
drop policy if exists ledger_driver_restrict_insert on public.ledger;
drop policy if exists ledger_driver_restrict_select on public.ledger;
drop policy if exists ledger_driver_restrict_update on public.ledger;

drop policy if exists editors_insert on public.ledger;
create policy editors_insert on public.ledger
for insert to authenticated
with check ((select private.team_role()) = any (array['owner'::text, 'editor'::text]));

drop policy if exists driver_portal_insert on public.ledger;
create policy driver_portal_insert on public.ledger
for insert to authenticated
with check (
  (select private.team_role()) = 'driver'::text
  and driver = (select private.my_driver())
  and amount > 0
  and entry_date is not null
  and created_by = (select auth.uid())
  and entered_by is null
  and vehicle is null
  and length(coalesce(note, '')) <= 500
  and (
    (kind = 'c'::text and source_type = 'ow'::text and source_name is null
      and charge = 'ow'::text and charge_name is null and expense_item is null)
    or
    (kind = 'x'::text and expense_item is not null and length(btrim(expense_item)) > 0
      and source_type is null and source_name is null and charge is null and charge_name is null)
  )
);

drop policy if exists team_read on public.clients;
create policy team_read on public.clients
for select to authenticated
using ((select private.team_role()) = any (array['owner'::text, 'editor'::text, 'viewer'::text]));

drop policy if exists client_payments_read on public.client_payments;
create policy client_payments_read on public.client_payments
for select to authenticated
using ((select private.team_role()) = any (array['owner'::text, 'editor'::text, 'viewer'::text]));

drop policy if exists team_read on public.driver_openings;
create policy team_read on public.driver_openings
for select to authenticated
using ((select private.team_role()) = any (array['owner'::text, 'editor'::text, 'viewer'::text]));

drop policy if exists team_read on public.ledger;
create policy team_read on public.ledger
for select to authenticated
using ((select private.team_role()) = any (array['owner'::text, 'editor'::text, 'viewer'::text]));

revoke all privileges on all tables in schema public from anon;
revoke truncate, references, trigger on all tables in schema public from authenticated;
revoke all privileges on all sequences in schema public from anon;
revoke update on all sequences in schema public from authenticated;
