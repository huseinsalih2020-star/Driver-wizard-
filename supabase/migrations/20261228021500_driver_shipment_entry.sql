-- Driver portal: allow tightly scoped shipment entry and safe lookup creation.
-- Shipment serials are generated centrally to avoid collisions between drivers
-- and administrators that cannot see one another's shipment rows.

begin;

create sequence if not exists public.shipments_serial_seq;

select setval(
  'public.shipments_serial_seq',
  greatest(coalesce((select max(serial) from public.shipments), 0), 0) + 1,
  false
);

alter sequence public.shipments_serial_seq owned by public.shipments.serial;
alter table public.shipments
  alter column serial set default nextval('public.shipments_serial_seq');

create or replace function private.assign_shipment_serial()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.serial := nextval('public.shipments_serial_seq');
  return new;
end;
$$;

revoke all on function private.assign_shipment_serial() from public, anon, authenticated;

drop trigger if exists shipments_assign_serial on public.shipments;
create trigger shipments_assign_serial
before insert on public.shipments
for each row execute function private.assign_shipment_serial();

grant usage, select on sequence public.shipments_serial_seq to authenticated;

drop policy if exists drivers_read_clients on public.clients;
create policy drivers_read_clients
on public.clients for select to authenticated
using ((select private.team_role()) = 'driver'::text);

drop policy if exists drivers_insert_clients on public.clients;
create policy drivers_insert_clients
on public.clients for insert to authenticated
with check (
  (select private.team_role()) = 'driver'::text
  and length(btrim(name)) between 1 and 200
);

drop policy if exists drivers_read_vehicles on public.vehicles;
create policy drivers_read_vehicles
on public.vehicles for select to authenticated
using ((select private.team_role()) = 'driver'::text);

drop policy if exists drivers_insert_vehicles on public.vehicles;
create policy drivers_insert_vehicles
on public.vehicles for insert to authenticated
with check (
  (select private.team_role()) = 'driver'::text
  and length(btrim(plate)) between 1 and 40
);

drop policy if exists drivers_insert_shipments on public.shipments;
create policy drivers_insert_shipments
on public.shipments for insert to authenticated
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
  and kind is null
);

commit;
