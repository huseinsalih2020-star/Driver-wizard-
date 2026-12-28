# Driver-wizard Android

Native Android companion application for the existing Driver-wizard web system.

## Shared backend
- Uses the existing Supabase project and the same username/password accounts.
- Username-to-email derivation mirrors the current web application.
- Uses the same Postgres tables and authenticated JWT/RLS policies.
- Rejects non-driver roles in the mobile UI. RLS remains the database security boundary.
- Uses only the public Supabase publishable key. No service-role or secret key is included.

## Current Android implementation
- Username/password sign-in and driver account verification.
- Driver, expense item, client and vehicle lookup loading.
- Custody and expense entry in public.ledger.
- Customer shipment entry in public.shipments.
- Shift start/end in public.driver_shifts.
- Consent-gated Android location foreground service writing public.driver_location_points.

## Build
Open this directory in Android Studio, or run:
gradle -p android :app:assembleDebug

## Production acceptance tests
- Authenticate with a real driver account and confirm the linked driver name.
- Verify custody source values and expense entries against production RLS.
- Verify shipment insert, shift start/end and GPS insert with an authenticated driver.
- Test a physical Android phone with screen locked and app in background.
- Verify location notification, battery restrictions and restart behavior.
- Offline persistence and retry queue are not implemented in this initial scaffold and must be completed before claiming offline support.
