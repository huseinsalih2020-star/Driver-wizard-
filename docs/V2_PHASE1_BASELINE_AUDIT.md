# Driver-wizard V2 — Phase 1 Baseline Audit

**Audit date:** 2027-01-01  
**Repository baseline:** `main` at `4889a8df55cfc987ebdf6e66afb8614cb9d36a87`  
**Supabase project:** `glxujojoexpufkigxmrz`  
**Scope:** Read-only inspection of repository files, deployed public schema metadata, RLS policies, selected RPC definitions, and Supabase security/performance advisors.

## 1. Change safety

- No production rows were read or modified as part of this audit.
- No database migration, RLS policy, grant, index, or Auth setting was changed.
- The existing schema and migration history were inspected read-only.
- Existing production deployment and Android signing configuration remain unchanged.

## 2. Verified baseline

| Area | Observed state |
|---|---|
| Public tables | 13 ordinary tables |
| RLS | Enabled on all 13 public tables; none observed without RLS |
| Driver access | Policies scope driver reads/writes using the authenticated driver mapping |
| Shipment access | Driver INSERT policy exists; driver read/update/delete policies were not observed |
| Driver location | INSERT is bound to the driver's identity and an open shift |
| Driver shifts | Driver SELECT is scoped to own shifts; start/end write policies exist |
| Android | Native Compose app, shared Supabase Auth/API, encrypted local financial outbox and WorkManager retries |
| Web | Static RTL HTML/JavaScript client deployed through GitHub Pages |
| CI | JavaScript static quality gate and Android unit-test/debug/release workflow are present |
| Migrations | 19 migrations are recorded in Supabase through the GPS 30-day retention migration |

## 3. Security findings

### S1 — Auth leaked-password protection disabled (configuration action required)

Supabase security advisor reports `auth_leaked_password_protection` as disabled. Enable leaked-password protection in Supabase Auth settings. This is an Auth dashboard setting and was not changed by this audit.

### S2 — Password minimum is four characters in administrative RPCs

The inspected `app_create_user`, `app_set_password`, and private `create_app_user` function definitions accept passwords from 4 to 72 characters. The web README also documents a four-character minimum. Align the client and server-side policy to a stronger minimum (recommended: 12 characters, subject to account migration/operational review), and test existing account reset flows before rollout.

### S3 — Public administrative RPCs use SECURITY DEFINER

The three public RPCs are executable by `authenticated` and use `SECURITY DEFINER`. Each inspected function checks `private.team_role() = 'owner'` before performing its privileged operation; `search_path` is set to empty. The private account-creation helper is not executable by `authenticated` in its current ACL.

The Supabase advisor warning is therefore a review signal, not proof that a non-owner can perform the operation. Keep the server-side owner check, add negative tests for driver/editor/viewer callers, verify the helper's grants and fixed object references, and do not revoke authenticated execution unless the web account-management flow is replaced.

### S4 — Authorization tests are not equivalent to static CI

The repository quality script checks client-side source patterns and migration text. It does not prove database RLS behavior under real JWTs. Add role-based integration tests for owner, editor, viewer, and driver using dedicated test accounts and non-production data.

### S5 — Audit trail and transactional financial workflows need validation

The repository security review identifies missing/unfinished immutable audit coverage and multi-request workflows that may partially complete. Inventory all financial and administrative write paths. Introduce server-side atomic transactions and tamper-resistant audit events only after documenting current behavior and designing compatible migrations.

## 4. Performance findings

Supabase performance advisor currently reports:

- Two foreign keys without covering indexes: `client_payments.client` and `ledger.vehicle`.
- Five tables with multiple permissive policies for the same role/action, including clients, shipments, and vehicles.
- Eight indexes reported unused in the advisor's observed period.

These are review candidates, not automatic deletion instructions. Index usage can be low because of limited workload or recent deployment. Measure representative query plans and traffic before adding, merging, or dropping indexes/policies.

## 5. Release and operational gaps

1. Run authenticated role-matrix tests against the deployed database.
2. Test Android offline outbox replay, token expiry, duplicate prevention, and recovery on a physical device.
3. Test foreground GPS behavior with screen locked and battery optimization enabled on the target Android devices.
4. Test 30-day GPS archive export/temporary restore using a manager account.
5. Exercise database backup and restore; verify data integrity and permissions after restore.
6. Add a documented rollback plan for every schema or policy migration.

## 6. Phase 1 exit criteria

- [x] Read-only repository and schema baseline captured.
- [x] RLS state inventoried for every public table.
- [x] Existing migrations and advisor findings recorded.
- [ ] Role-based RLS tests executed with real test identities.
- [ ] Administrative RPC negative tests executed.
- [ ] Auth password-protection setting enabled and verified.
- [ ] Backup/restore drill completed.
- [ ] End-to-end web/Android smoke test completed.

## 7. Recommended implementation order

1. Add authenticated role-matrix and RPC authorization tests (without changing production policies).
2. Align password policy and enable leaked-password protection with an owner-approved rollout.
3. Review financial write paths for atomicity, idempotency, and audit coverage.
4. Measure query plans before making index or RLS-policy performance changes.
5. Complete physical-device Android and manager archive acceptance tests.
6. Proceed to the V2 manager dashboard and Android feature work after Phase 1 exit criteria are satisfied.
