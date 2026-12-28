-- Keep detailed GPS points for 30 days. Shift records remain for operational history.
-- pg_cron runs this cleanup once per day (UTC).
create extension if not exists pg_cron with schema pg_catalog;

do $$
declare
  existing_job_id bigint;
begin
  select jobid into existing_job_id
  from cron.job
  where jobname = 'driver-wizard-gps-retention-30d';

  if existing_job_id is not null then
    perform cron.unschedule(existing_job_id);
  end if;

  perform cron.schedule(
    'driver-wizard-gps-retention-30d',
    '15 0 * * *',
    $cleanup$
      delete from public.driver_location_points
      where captured_at < now() - interval '30 days';
    $cleanup$
  );
end
$$;
