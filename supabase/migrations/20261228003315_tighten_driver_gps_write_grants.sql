create index if not exists driver_shifts_started_by_idx on public.driver_shifts(started_by);
revoke update, delete on public.driver_location_points from authenticated;
revoke all on public.driver_shifts, public.driver_location_points from anon;
