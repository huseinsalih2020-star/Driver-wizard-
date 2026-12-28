-- Applied on Supabase as 20261228003141_protect_driver_shift_start_fields
create or replace function private.guard_driver_shift_update()
returns trigger language plpgsql set search_path = '' as $$
begin
  if (select private.team_role()) = 'driver' then
    if new.id is distinct from old.id
       or new.driver is distinct from old.driver
       or new.vehicle is distinct from old.vehicle
       or new.started_by is distinct from old.started_by
       or new.started_at is distinct from old.started_at
       or new.odometer_start is distinct from old.odometer_start
       or new.fuel_start_pct is distinct from old.fuel_start_pct
       or new.vehicle_condition_start is distinct from old.vehicle_condition_start
       or new.location_consent_at is distinct from old.location_consent_at
       or old.ended_at is not null
       or new.ended_at is null then
      raise exception 'Drivers may only close their own active shift; start details are immutable';
    end if;
  end if;
  return new;
end;
$$;
drop trigger if exists guard_driver_shift_update on public.driver_shifts;
create trigger guard_driver_shift_update before update on public.driver_shifts
for each row execute function private.guard_driver_shift_update();
revoke all on function private.guard_driver_shift_update() from public,anon,authenticated;
