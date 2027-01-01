-- Per-driver action permissions. Existing driver accounts retain their current
-- capabilities; newly created driver accounts start with all three permissions off.
-- This migration is reviewed in GitHub first and is NOT auto-applied by Pages/CI.

begin;

alter table public.team_members
  add column if not exists allow_custody boolean not null default true,
  add column if not exists allow_expenses boolean not null default true,
  add column if not exists allow_gps boolean not null default true;

-- Preserve existing driver behavior while making the default for future accounts deny-by-default.
alter table public.team_members
  alter column allow_custody set default false,
  alter column allow_expenses set default false,
  alter column allow_gps set default false;

create or replace function private.driver_has_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select case p_permission
      when 'custody' then tm.allow_custody
      when 'expenses' then tm.allow_expenses
      when 'gps' then tm.allow_gps
      else false
    end
    from public.team_members tm
    where tm.email = lower((select auth.jwt()) ->> 'email')
      and tm.role = 'driver'
    limit 1
  ), false);
$$;

revoke all on function private.driver_has_permission(text) from public, anon;
grant execute on function private.driver_has_permission(text) to authenticated;

-- Split administrator writes from driver writes, so a driver cannot use the
-- broad editor policy as a bypass for the per-action controls.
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
  -- entered_by is stamped by the BEFORE INSERT trigger; do not test it here.
  and vehicle is null
  and length(coalesce(note, '')) <= 500
  and (
    (kind = 'c'::text
      and (select private.driver_has_permission('custody'))
      and expense_item is null
      and source_type = any (array['ow'::text, 'cl'::text, 'dr'::text, 'ot'::text])
      and (
        (source_type = 'ow'::text and source_name is null and charge = 'ow'::text and charge_name is null)
        or
        (source_type = any (array['cl'::text, 'dr'::text])
          and length(btrim(coalesce(source_name, ''))) between 1 and 200
          and charge = 's'::text and charge_name is null)
        or
        (source_type = 'ot'::text
          and length(btrim(coalesce(source_name, ''))) between 1 and 200
          and charge = 'ot'::text and charge_name = source_name)
      ))
    or
    (kind = 'x'::text
      and (select private.driver_has_permission('expenses'))
      and expense_item is not null and length(btrim(expense_item)) > 0
      and source_type is null and source_name is null and charge is null and charge_name is null)
  )
);

drop policy if exists driver_shifts_insert on public.driver_shifts;
create policy driver_shifts_insert on public.driver_shifts
for insert to authenticated
with check (
  (select private.team_role()) = 'driver'::text
  and (select private.driver_has_permission('gps'))
  and driver = (select private.my_driver())
  and started_by = (select auth.uid())
  and ended_at is null
  and location_consent_at is not null
);

-- A driver whose GPS permission is revoked during an open shift may still end
-- that shift, but cannot start another one or continue sending location points.
drop policy if exists driver_shifts_update on public.driver_shifts;
create policy driver_shifts_update on public.driver_shifts
for update to authenticated
using (
  (select private.team_role()) = any (array['owner'::text, 'editor'::text])
  or (
    (select private.team_role()) = 'driver'::text
    and driver = (select private.my_driver())
    and ended_at is null
  )
)
with check (
  (select private.team_role()) = any (array['owner'::text, 'editor'::text])
  or (
    (select private.team_role()) = 'driver'::text
    and driver = (select private.my_driver())
    and started_by = (select auth.uid())
    and (ended_at is not null or (select private.driver_has_permission('gps')))
  )
);

drop policy if exists driver_location_points_insert on public.driver_location_points;
create policy driver_location_points_insert on public.driver_location_points
for insert to authenticated
with check (
  (select private.team_role()) = 'driver'::text
  and (select private.driver_has_permission('gps'))
  and driver = (select private.my_driver())
  and exists (
    select 1
    from public.driver_shifts s
    where s.id = shift_id
      and s.driver = driver_location_points.driver
      and s.ended_at is null
  )
);

commit;
