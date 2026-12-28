# Driver-wizard Android

Native Android companion for the existing Driver-wizard system.

## Shared backend and security
- Uses the existing Supabase project, Auth accounts, Postgres tables and RLS.
- Username-to-email derivation mirrors the current web app.
- Rejects non-driver roles in the mobile UI; database RLS remains the security boundary.
- Includes only the public publishable key. No service-role or secret key is shipped.
- Session tokens used by background sync are stored with Android Keystore-backed encrypted preferences.
- Pending financial payloads are encrypted at rest with an Android Keystore AES-GCM key.

## Driver features
- Custody and expense entry in `public.ledger`.
- Customer shipment entry in `public.shipments`.
- Shift start/end in `public.driver_shifts`.
- Consent-gated foreground GPS service writing `public.driver_location_points`.
- Client and vehicle lookup selection.
- Form validation for dates, positive amounts/quantities, fuel percentages and odometer continuity.

## Offline financial entry queue
- Ledger and shipment entries are stored in an encrypted local SQLite outbox when the network is unavailable.
- WorkManager retries synchronization when a network connection returns.
- A device-generated `client_request_id` is reused for every retry to prevent duplicate inserts after uncertain network outcomes.
- The additive migration `supabase/migrations/20261228020000_driver_mobile_offline_idempotency.sql` must be applied to Supabase before offline sync can be enabled.
- Shift start/end and GPS points still require connectivity; location buffering is a separate follow-up.
- If a saved access token expires, sign in again to refresh the token available to the sync worker; pending rows remain on the device.

## Build
Open this directory in Android Studio or run:

```bash
gradle -p android :app:testDebugUnitTest
gradle -p android :app:assembleDebug
```

## Release acceptance
- Test with a dedicated driver account and designated test data.
- Test offline ledger/shipment entry, force-stop/reopen, network return and duplicate prevention.
- Verify RLS, Storage policies, GPS while screen-locked, Android notification permissions and battery optimization on physical devices.
- Debug APK is for testing only; production distribution requires a signed release build.
