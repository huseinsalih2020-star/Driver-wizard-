# Driver-wizard V2 — Android Reliability Review

**Review date:** 2027-01-01  
**Reviewed baseline:** `main` at `4889a8df55cfc987ebdf6e66afb8614cb9d36a87`  
**Scope:** Static review of the Android Compose app's Supabase API client, encrypted outbox, WorkManager sync worker, and foreground GPS service. This is not a physical-device acceptance test.

## 1. Verified strengths

- Financial outbox rows are encrypted with AES-GCM using an Android Keystore key.
- Outbox table names are constrained to `ledger` and `shipments`.
- Each queued operation carries a stable request UUID and uses PostgREST `on_conflict=client_request_id` with ignore-duplicates semantics.
- WorkManager requires network connectivity and uses unique work to avoid parallel duplicate workers.
- The driver app uses the public publishable Supabase key and the authenticated user's access token; no service-role key is present in the inspected client.
- The GPS service runs as a foreground service, uses the GPS provider only, and rate-limits submissions to one per minute.

## 2. Reliability gaps to close

### A1 — GPS delivery failures are silently dropped

In `DriverLocationService.onLocationChanged`, the call to `insertLocation` is wrapped in `runCatching` with no retry, persistent queue, or visible failure state. A network interruption or expired token can therefore lose a location point. Financial operations have an encrypted outbox, but GPS points do not.

**Recommended change:** implement a bounded, encrypted location buffer with a retention cap and explicit consent-aware retry. Keep the one-minute collection limit and apply backoff. Do not persist more than the agreed 30-day retention window. Add tests for queue overflow, retry, shift closure, and logout.

### A2 — Corrupt or undecryptable outbox payload can fail the entire sync batch

The worker calls `store.pending()`, which decrypts all selected rows before processing begins. A single invalid ciphertext or unavailable Keystore key can throw before per-operation error handling and prevent later valid rows in that batch from syncing.

**Recommended change:** isolate decryption failures per row, preserve the original encrypted record for diagnosis, and surface a recoverable error state. Do not silently delete financial entries. Add tests for a corrupt first row followed by a valid row and for Keystore invalidation.

### A3 — Retry behavior needs deterministic tests

The worker returns failure for 4xx responses and retry for other errors. A later login schedules work again, but the behavior for expired sessions, permission errors, validation errors, and transient server errors should be explicitly tested and reflected in the UI.

**Recommended change:** classify 401/403, validation 4xx, rate limiting, and 5xx/network failures separately. Keep invalid business payloads pending for user correction rather than retrying indefinitely. Ensure login refresh re-enqueues pending work and reports the reason for blocked records.

### A4 — GPS service lifecycle and shift transitions need device validation

The service receives access token, shift ID, and driver name through start intent extras, then runs independently. Static inspection cannot establish behavior under process death, token expiry, permission revocation, battery optimization, app update, or rapid shift end/start transitions.

**Required device tests:** start shift, lock screen, background app, temporarily lose network, revoke location permission, end shift, restart process, and verify that no points are written to a closed shift.

## 3. Financial integrity test matrix

| Scenario | Expected result |
|---|---|
| Submit while offline | Encrypted local record is created and visible as pending |
| Network returns | One server row is created; local row is removed only after success |
| Same request retried | No duplicate ledger/shipment row |
| Token expires | Pending record remains; user re-authenticates; sync resumes |
| API rejects business data | Record remains available with actionable error; no silent deletion |
| One outbox row is corrupt | Other valid rows continue syncing; corrupt row is surfaced |
| App process is killed | Pending records survive process restart |
| App is upgraded | Pending records remain readable and syncable |

## 4. Phase 1 acceptance boundary

- [x] Static Android code review completed.
- [x] Encrypted financial outbox and idempotent request path identified.
- [ ] Automated outbox worker tests for retry, 401, 4xx, 5xx, and corrupt payload.
- [ ] Physical-device offline/online test completed.
- [ ] Physical-device GPS lifecycle test completed.
- [ ] Confirm Android backup behavior for the encrypted database and Keystore key.

No Android application code or production database settings were changed as part of this review.
