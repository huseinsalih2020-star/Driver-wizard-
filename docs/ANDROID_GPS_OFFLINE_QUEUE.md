# Android GPS Offline Queue

## Behavior
- The Android location foreground service continues collecting one GPS point at most once per minute.
- It first attempts an idempotent insert to `driver_location_points`.
- If the request fails, the point is serialized and stored in the existing encrypted SQLite outbox using Android Keystore-backed AES-GCM encryption.
- WorkManager retries queued points when a network connection is available, draining up to 500 operations per run in batches of 50; larger queues continue through WorkManager backoff.
- A damaged encrypted row is isolated as blocked instead of preventing later valid operations from syncing.
- GPS replay uses the existing unique key `(shift_id, captured_at)` with PostgREST `on_conflict` and `resolution=ignore-duplicates`. This prevents a duplicate when the original request reached Postgres but the response was lost.
- Financial ledger and shipment operations continue using their existing `client_request_id` idempotency key.
- No Supabase schema, RLS, grant, or production-data changes are included.

## Local database upgrade
The outbox schema is upgraded from version 2 to 3. The migration rebuilds only the local SQLite `pending_ops` table to allow `driver_location_points` as an operation type, while copying every existing encrypted row, attempt count, error, and status unchanged.

## Operational limits
- Queued GPS points require the driver to authenticate again if the access token expires before replay.
- The existing RLS rule requires the driver's shift to be open when a GPS point is inserted. If a shift is closed before queued points replay, the server may reject those points; they remain in the blocked encrypted outbox and are not discarded.
- GPS rows in the local queue are pruned after 30 days, matching the agreed GPS retention window. Financial outbox rows are not subject to this GPS cleanup.
- The queue is local to the device. Uninstalling or clearing app data removes it; it is not a substitute for a server backup.
- Android may still suspend location collection under manufacturer battery restrictions or revoked permissions.
- The manager archive continues to follow the existing 30-day server retention policy.

## Required device verification
1. Start a shift with location permission and explicit consent.
2. Disable mobile data/Wi-Fi; wait for at least two GPS collection intervals.
3. Re-enable connectivity while the shift remains open; verify queued points drain and appear once in the manager route.
4. Repeat with a network interruption immediately after sending a point; verify the unique key prevents duplicates.
5. Expire the session; verify queued points remain and can sync after signing in again.
6. Verify a 403 response blocks only the rejected point and does not delete it or stop later valid outbox operations.
7. Upgrade an installation with version-2 pending ledger/shipment rows; verify all rows remain readable and sync normally after the database upgrade.

CI validates Kotlin compilation and unit tests. The physical-device scenarios above remain release-gate checks and are not claimed as completed by CI.
