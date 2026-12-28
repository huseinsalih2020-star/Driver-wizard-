-- Applied on Supabase as 20261228003100_driver_shifts_and_mobile_gps_tracking
create table if not exists public.driver_shifts (
  id uuid primary key default gen_random_uuid(),
  driver text not null references public.drivers(name) on update cascade on delete restrict,
  vehicle text not null references public.vehicles(plate) on update cascade on delete restrict,
  started_by uuid not null default auth.uid() references auth.users(id),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  odometer_start numeric(12,1) not null check (odometer_start >= 0),
  odometer_end numeric(12,1) check (odometer_end is null or odometer_end >= odometer_start),
  fuel_start_pct numeric(5,2) check (fuel_start_pct is null or fuel_start_pct between 0 and 100),
  fuel_end_pct numeric(5,2) check (fuel_end_pct is null or fuel_end_pct between 0 and 100),
  vehicle_condition_start text,
  vehicle_condition_end text,
  end_note text check (end_note is null or length(end_note) <= 1000),
  location_consent_at timestamptz not null,
  created_at timestamptz not null default now(),
  constraint driver_shifts_end_after_start check (ended_at is null or ended_at > started_at)
);
create unique index if not exists driver_shifts_one_open_per_driver on public.driver_shifts(driver) where ended_at is null;
create unique index if not exists driver_shifts_one_open_per_vehicle on public.driver_shifts(vehicle) where ended_at is null;
create index if not exists driver_shifts_driver_started_idx on public.driver_shifts(driver, started_at desc);
create index if not exists driver_shifts_vehicle_started_idx on public.driver_shifts(vehicle, started_at desc);

create table if not exists public.driver_location_points (
  id bigint generated always as identity primary key,
  shift_id uuid not null references public.driver_shifts(id) on delete cascade,
  driver text not null references public.drivers(name) on update cascade on delete restrict,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  accuracy_m double precision check (accuracy_m is null or accuracy_m between 0 and 10000),
  speed_mps double precision check (speed_mps is null or speed_mps between 0 and 150),
  heading_deg double precision check (heading_deg is null or heading_deg between 0 and 360),
  captured_at timestamptz not null,
  received_at timestamptz not null default now(),
  unique (shift_id, captured_at)
);
create index if not exists driver_location_points_shift_time_idx on public.driver_location_points(shift_id, captured_at desc);
create index if not exists driver_location_points_driver_time_idx on public.driver_location_points(driver, captured_at desc);

alter table public.driver_shifts enable row level security;
alter table public.driver_location_points enable row level security;

drop policy if exists driver_shifts_read on public.driver_shifts;
create policy driver_shifts_read on public.driver_shifts for select to authenticated
using (((select private.team_role()) in ('owner','editor','viewer')) or (((select private.team_role())='driver') and driver=(select private.my_driver())));
drop policy if exists driver_shifts_insert on public.driver_shifts;
create policy driver_shifts_insert on public.driver_shifts for insert to authenticated
with check ((select private.team_role())='driver' and driver=(select private.my_driver()) and started_by=(select auth.uid()) and ended_at is null and location_consent_at is not null);
drop policy if exists driver_shifts_update on public.driver_shifts;
create policy driver_shifts_update on public.driver_shifts for update to authenticated
using (((select private.team_role()) in ('owner','editor')) or (((select private.team_role())='driver') and driver=(select private.my_driver()) and ended_at is null))
with check (((select private.team_role()) in ('owner','editor')) or (((select private.team_role())='driver') and driver=(select private.my_driver()) and started_by=(select auth.uid())));

drop policy if exists driver_location_points_read on public.driver_location_points;
create policy driver_location_points_read on public.driver_location_points for select to authenticated
using (((select private.team_role()) in ('owner','editor','viewer')) or (((select private.team_role())='driver') and driver=(select private.my_driver())));
drop policy if exists driver_location_points_insert on public.driver_location_points;
create policy driver_location_points_insert on public.driver_location_points for insert to authenticated
with check ((select private.team_role())='driver' and driver=(select private.my_driver()) and exists (
 select 1 from public.driver_shifts s where s.id=shift_id and s.driver=driver_location_points.driver and s.ended_at is null
));
grant select,insert,update on public.driver_shifts to authenticated;
grant select,insert on public.driver_location_points to authenticated;
revoke delete on public.driver_shifts, public.driver_location_points from anon,authenticated;
