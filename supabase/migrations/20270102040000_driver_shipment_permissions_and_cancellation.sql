-- Per-user driver shipment permissions and audited soft cancellation.
begin;

alter table public.team_members
  add column if not exists allow_shipments boolean not null default true,
  add column if not exists allow_cancel_shipments boolean not null default false;

-- Existing driver accounts retain their current ability to register shipments.
-- New accounts are denied by default until the owner explicitly enables access.
alter table public.team_members
  alter column allow_shipments set default false,
  alter column allow_cancel_shipments set default false;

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
      when 'shipments' then tm.allow_shipments
      when 'cancel_shipments' then tm.allow_cancel_shipments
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

alter table public.shipments
  add column if not exists canceled_at timestamptz,
  add column if not exists canceled_by uuid,
  add column if not exists cancellation_reason text;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'shipments_cancellation_reason_length'
      and conrelid = 'public.shipments'::regclass
  ) then
    alter table public.shipments
      add constraint shipments_cancellation_reason_length
      check (cancellation_reason is null or length(btrim(cancellation_reason)) between 3 and 500);
  end if;
end;
$$;

-- Drivers can see only their own submitted shipments, which enables a safe
-- cancellation history without exposing other drivers' records.
drop policy if exists driver_read_own_shipments on public.shipments;
create policy driver_read_own_shipments on public.shipments
for select to authenticated
using (
  (select private.team_role()) = 'driver'
  and driver = (select private.my_driver())
  and created_by = (select auth.uid())
);

drop policy if exists drivers_insert_shipments on public.shipments;
create policy drivers_insert_shipments on public.shipments
for insert to authenticated
with check (
  (select private.team_role()) = 'driver'
  and (select private.driver_has_permission('shipments'))
  and driver = (select private.my_driver())
  and created_by = (select auth.uid())
  and ship_date is not null
  and serial > 0
  and item = any (array['رمل'::text, 'سن1'::text, 'سن2'::text])
  and trips > 0
  and cubic > 0
  and price >= 0
);

drop policy if exists driver_cancel_own_shipments on public.shipments;
create policy driver_cancel_own_shipments on public.shipments
for update to authenticated
using (
  (select private.team_role()) = 'driver'
  and (select private.driver_has_permission('cancel_shipments'))
  and driver = (select private.my_driver())
  and created_by = (select auth.uid())
  and canceled_at is null
)
with check (
  (select private.team_role()) = 'driver'
  and (select private.driver_has_permission('cancel_shipments'))
  and driver = (select private.my_driver())
  and created_by = (select auth.uid())
  and canceled_at is not null
  and canceled_by = (select auth.uid())
  and length(btrim(coalesce(cancellation_reason, ''))) between 3 and 500
);

-- Limit driver UPDATE to cancellation metadata only. Existing owner/editor
-- policies and their grants remain unchanged.
grant update (canceled_at, canceled_by, cancellation_reason)
on public.shipments to authenticated;

grant update (allow_shipments, allow_cancel_shipments)
on public.team_members to authenticated;


-- The shipments table already has a table-level UPDATE grant for the
-- administrative editor workflow. RLS alone cannot constrain which columns
-- a driver changes, so enforce a strict transition at the trigger boundary.
create or replace function private.guard_driver_shipment_cancellation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select private.team_role()) = 'driver'::text then
    if old.canceled_at is not null
       or new.canceled_at is null
       or new.canceled_by is distinct from (select auth.uid())
       or length(btrim(coalesce(new.cancellation_reason, ''))) not between 3 and 500
       or (to_jsonb(new) - array['canceled_at','canceled_by','cancellation_reason'])
          is distinct from
          (to_jsonb(old) - array['canceled_at','canceled_by','cancellation_reason']) then
      raise exception 'Driver may only cancel an own shipment once and must provide a reason'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function private.guard_driver_shipment_cancellation() from public, anon, authenticated;
drop trigger if exists guard_driver_shipment_cancellation on public.shipments;
create trigger guard_driver_shipment_cancellation
before update on public.shipments
for each row execute function private.guard_driver_shipment_cancellation();

commit;
