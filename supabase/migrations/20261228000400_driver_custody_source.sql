-- Allow drivers to record the actual source of received custody.
-- The driver remains bound to their own account and cannot set another driver
-- as the receiving driver. Non-company source names are supplied explicitly.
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
      (
        kind = 'c'::text
        and expense_item is null
        and source_type in ('ow'::text, 'cl'::text, 'dr'::text, 'ot'::text)
        and (
          (source_type = 'ow'::text and source_name is null
            and charge = 'ow'::text and charge_name is null)
          or
          (source_type in ('cl'::text, 'dr'::text)
            and length(btrim(coalesce(source_name, ''))) between 1 and 200
            and charge = 's'::text and charge_name is null)
          or
          (source_type = 'ot'::text
            and length(btrim(coalesce(source_name, ''))) between 1 and 200
            and charge = 'ot'::text and charge_name = source_name)
        )
      )
      or
      (
        kind = 'x'::text
        and expense_item is not null
        and length(btrim(expense_item)) > 0
        and source_type is null and source_name is null
        and charge is null and charge_name is null
      )
    )
  )
);
