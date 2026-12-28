# GPS retention and backup policy

- Detailed rows in `public.driver_location_points` are retained for 30 days.
- A daily Supabase Cron job deletes only GPS point rows older than 30 days.
- `public.driver_shifts` is deliberately retained; the cleanup does not cascade into shift records because it deletes point rows, not shifts.
- Managers with owner/editor roles can download a JSON backup of the most recent 30 days from **GPS Archive** in the web manager page.
- A backup is restored only into browser memory for route review. It is never uploaded back to Supabase, creates no database rows, and is cleared after 30 minutes, logout, or page reload.
- Backup files can contain precise location history. Store them in an access-controlled location and share only with authorized personnel.
- The export is generated on demand and is not a managed offsite backup. Managers must download and retain the file themselves before the 30-day cleanup.
