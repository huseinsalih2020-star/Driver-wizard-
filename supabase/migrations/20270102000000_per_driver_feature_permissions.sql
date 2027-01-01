-- Per-driver permissions for custody, expenses, and GPS.
-- Existing driver accounts retain their current capabilities; new driver accounts default to deny.
begin;

alter table public.team_members
  add column if not exists can_record_custody boolean not null default false,
  add column if not exists can_record_expenses boolean not null default false,
  add column if not exists can_use_gps boolean not null default false;

update public.team_members
set can_record_custody = true,
    can_record_expenses = true,
    can_use_gps = true
where role = 'driver'
  and can_record_custody = false
  and can_record_expenses = false
  and can_use_gps = false;

create or replace function private.driver_has_permission(p_permission text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select case p_permission
      when 'custody' then tm.can_record_custody
      when 'expense' then tm.can_record_expenses
      when 'gps' then tm.can_use_gps
      else false
    end
    from public.team_members tm
    where tm.email = lower(coalesce((select auth.jwt()) ->> 'email', ''))
      and tm.role = 'driver'
  ), false);
$$;

revoke all on function private.driver_has_permission(text) from public, anon;
grant execute on function private.driver_has_permission(text) to authenticated;

-- Keep editor/owner write access separate from the driver's per-kind permissions.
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
    (
      kind = 'c'::text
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
      )
    )
    or
    (
      kind = 'x'::text
      and (select private.driver_has_permission('expense'))
      and expense_item is not null
      and length(btrim(expense_item)) > 0
      and source_type is null
      and source_name is null
      and charge is null
      and charge_name is null
    )
  )
);

drop policy if exists driver_shifts_insert on public.driver_shifts;
create policy driver_shifts_insert on public.driver_shifts
for insert to authenticated
with check (
  (select private.team_role()) = 'driver'
  and (select private.driver_has_permission('gps'))
  and driver = (select private.my_driver())
  and started_by = (select auth.uid())
  and ended_at is null
  and location_consent_at is not null
);

drop policy if exists driver_location_points_insert on public.driver_location_points;
create policy driver_location_points_insert on public.driver_location_points
for insert to authenticated
with check (
  (select private.team_role()) = 'driver'
  and (select private.driver_has_permission('gps'))
  and driver = (select private.my_driver())
  and exists (
    select 1 from public.driver_shifts s
    where s.id = shift_id
      and s.driver = driver_location_points.driver
      and s.ended_at is null
  )
);

create or replace function public.app_create_driver_user_with_permissions(
  p_username text,
  p_password text,
  p_driver text,
  p_can_record_custody boolean default false,
  p_can_record_expenses boolean default false,
  p_can_use_gps boolean default false
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  if (select private.team_role()) is distinct from 'owner' then
    raise exception 'not allowed';
  end if;

  perform private.create_app_user(p_username, p_password, 'driver', p_driver);
  v_email := private.uname_email(p_username);

  update public.team_members
  set can_record_custody = coalesce(p_can_record_custody, false),
      can_record_expenses = coalesce(p_can_record_expenses, false),
      can_use_gps = coalesce(p_can_use_gps, false)
  where email = v_email and role = 'driver';

  if not found then
    raise exception 'driver user not found';
  end if;
end;
$$;

create or replace function public.app_update_driver_permissions(
  p_username text,
  p_can_record_custody boolean,
  p_can_record_expenses boolean,
  p_can_use_gps boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text := private.uname_email(p_username);
begin
  if (select private.team_role()) is distinct from 'owner' then
    raise exception 'not allowed';
  end if;

  update public.team_members
  set can_record_custody = coalesce(p_can_record_custody, false),
      can_record_expenses = coalesce(p_can_record_expenses, false),
      can_use_gps = coalesce(p_can_use_gps, false)
  where email = v_email and role = 'driver';

  if not found then
    raise exception 'driver user not found';
  end if;
end;
$$;

revoke all on function public.app_create_driver_user_with_permissions(text, text, text, boolean, boolean, boolean) from public, anon;
revoke all on function public.app_update_driver_permissions(text, boolean, boolean, boolean) from public, anon;
grant execute on function public.app_create_driver_user_with_permissions(text, text, text, boolean, boolean, boolean) to authenticated;
grant execute on function public.app_update_driver_permissions(text, boolean, boolean, boolean) to authenticated;

commit;
