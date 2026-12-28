-- Bind the audit username to the authenticated team member.
-- Applied as migration 20261228000251; superseded by 20261228000310 after
-- verifying the BEFORE INSERT audit trigger stamps entered_by.

drop policy if exists editors_insert on public.ledger;
create policy editors_insert on public.ledger
for insert to authenticated
with check (
  (select private.team_role()) = any (array['owner'::text, 'editor'::text])
  or (
    (select private.team_role()) = 'driver'::text
    and driver = (select private.my_driver())
    and amount > 0
    and entry_date is not null
    and created_by = (select auth.uid())
    and entered_by = (
      select tm.username
      from public.team_members tm
      where tm.email = lower((select auth.jwt()) ->> 'email')
    )
    and vehicle is null
    and length(coalesce(note, '')) <= 500
    and (
      (kind = 'c'::text and source_type = 'ow'::text and source_name is null
        and charge = 'ow'::text and charge_name is null and expense_item is null)
      or
      (kind = 'x'::text and expense_item is not null and length(btrim(expense_item)) > 0
        and source_type is null and source_name is null and charge is null and charge_name is null)
    )
  )
);
