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
- Shift start/end remain online operations in the current app. GPS points are buffered locally in the encrypted outbox when upload fails and replayed by WorkManager when connectivity returns.
- GPS replay is idempotent using the existing `(shift_id, captured_at)` key; the database must already contain the approved idempotency migration.
- A queued GPS point may be rejected if the shift is closed before replay because the existing server policy requires an open shift. Rejected rows remain visible as blocked; they are not silently discarded.
- Physical-device testing is still required for GPS interruptions, Android background restrictions, and queue recovery. CI success alone does not prove these behaviors.
- If a saved access token expires, sign in again to refresh the token available to the sync worker; pending rows remain on the device.

## Build

Open this directory in Android Studio or run:

```bash
gradle -p android :app:testDebugUnitTest
gradle -p android :app:assembleDebug
```

## Signed production Release

The Release workflow requires a valid app-signing keystore. Do not reuse any signing material that may have been exposed or copied into chat history. Generate and securely back up a new key before public distribution. A new signing key will not update installations signed with a different key; plan the app's first public release accordingly.

1. In the GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret**.
2. Add these four secrets (never put their values in source files or commits):
   - `ANDROID_KEYSTORE_BASE64`: Base64 encoding of the new `.p12` / `.jks` / `.keystore` file.
   - `ANDROID_KEYSTORE_PASSWORD`: keystore password.
   - `ANDROID_KEY_ALIAS`: exact alias of the signing key.
   - `ANDROID_KEY_PASSWORD`: password for that alias.
3. On Windows PowerShell, generate the Base64 value locally with:
   ```powershell
   [Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\\secure\\your-release-key.jks")) | Set-Clipboard
   ```
   Paste the clipboard contents only into the GitHub secret value field. Keep the original keystore and a secure backup outside GitHub.
4. Open **Actions → Android Build → Run workflow**, select the `main` branch, set `build_release` to true, then run it.
5. Download the `driver-wizard-android-release` artifact after the workflow succeeds.

The workflow restores the key only on the temporary GitHub runner, builds the signed APK, uploads the artifact, and removes the temporary keystore. The signing secrets are not needed for Debug builds. Keep the new keystore and its recovery copy in secure, access-controlled storage. Never send keystore contents or passwords in chat or commit them to the repository.

## Release acceptance
- Test with a dedicated driver account and designated test data.
- Test offline ledger/shipment entry, force-stop/reopen, network return and duplicate prevention.
- Verify RLS, Storage policies, GPS while screen-locked, Android notification permissions and battery optimization on physical devices.
- Debug APK is for testing only; production distribution requires a signed release build.
