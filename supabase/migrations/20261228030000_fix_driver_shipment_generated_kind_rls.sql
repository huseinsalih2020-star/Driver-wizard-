-- Fix driver shipment INSERT policy.
-- shipments.kind is a generated column derived from item and is never NULL.
-- Keep driver identity, ownership, and business validation checks intact.

begin;

drop policy if exists drivers_insert_shipments on public.shipments;

create policy drivers_insert_shipments
on public.shipments
for insert
to authenticated
with check (
  (select private.team_role()) = 'driver'::text
  and driver = (select private.my_driver())
  and created_by = (select auth.uid())
  and ship_date is not null
  and serial > 0
  and item = any (array['رمل'::text, 'سن1'::text, 'سن2'::text])
  and trips > 0
  and cubic > 0
  and price >= 0
);

commit;
