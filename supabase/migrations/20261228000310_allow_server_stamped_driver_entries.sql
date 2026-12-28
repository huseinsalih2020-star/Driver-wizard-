-- The BEFORE INSERT set_entered_by trigger stamps entered_by from the
-- authenticated team_members row. Do not require entered_by in WITH CHECK:
-- PostgreSQL evaluates the policy before that trigger's resulting row value
-- can satisfy a predicate that expects the stamped username.
-- Applied to the linked Supabase project as migration 20261228000310.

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
