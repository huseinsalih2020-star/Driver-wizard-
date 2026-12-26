# Security and Reliability Baseline

**Branch:** `develop/security-baseline`  
**Scope:** Initial repository review of the static HTML/JavaScript client and its Supabase integration.  
**Status:** Findings are based on the repository files only. Database policies, triggers, functions, and grants must be inspected in Supabase before declaring the system secure.

## Executive summary

The application uses Supabase Auth and direct browser-to-PostgREST access. This is a valid deployment model only when every exposed table and every privileged database function is protected by server-side authorization. Hiding controls in the browser is a usability feature, not an authorization boundary.

No production database policy or RPC implementation was available in this repository review. Do not assume that a client-side check protects data.

## Findings and required actions

### P0 — Verify database authorization before production use

- The client reads `team_members` after authentication and uses the returned `role` to set `document.body.dataset.role`.
- The UI hides selected controls for the `viewer` role, but browser-side visibility rules can be bypassed.
- The application performs direct inserts, updates, and deletes against business tables.
- The repository README documents policies for `client_payments` only. That is not evidence that the other tables have equivalent protection.

**Required:** enable RLS on every exposed business table; define explicit SELECT and write policies for `owner`, `editor`, and `viewer`; restrict role administration to an authorized owner; verify grants and test policies using real authenticated sessions. Deny by default.

Tables observed in client queries include:

`drivers`, `vehicles`, `clients`, `expense_items`, `shipments`, `ledger`, `driver_openings`, `opening_expenses`, `client_advances`, `client_payments`, and `team_members`.

### P0 — Audit privileged RPC functions

The client invokes:

- `app_create_user`
- `app_set_password`
- `app_delete_user`

Their SQL definitions are not present in this repository. Review their ownership, `SECURITY DEFINER` usage, fixed `search_path`, caller authorization, input validation, and error handling. A caller must not be able to create an owner, change another user's password, or delete users unless explicitly authorized by database-side rules.

### P1 — Strengthen credential policy

The user-management UI currently accepts passwords of at least four characters, while the self-service password form requires six. Align the client and Supabase Auth password policy. Prefer a substantially stronger minimum, rate limiting, and MFA for owner accounts. The database/Auth service must enforce the policy; client validation alone is insufficient.

### P1 — Make multi-step writes atomic

Some workflows issue multiple independent requests. For example, adding a ledger entry can first create a missing lookup row and then insert the ledger row; opening balances are saved through separate upserts. A failure between requests can leave partial state.

**Required:** move business-critical multi-step operations into PostgreSQL functions/transactions. Return a single success/failure result and write the audit event in the same transaction.

### P1 — Add an immutable audit trail

Record actor identity, action, table/entity, entity ID, timestamp, and relevant before/after values for sensitive changes, especially financial records, user/role administration, and deletions. Generate audit records server-side; do not trust client-supplied actor IDs.

### P1 — Verify financial invariants in the database

Validate positive amounts, valid dates, foreign-key relationships, and allowed enum/status values at database level. Prevent duplicate submissions with idempotency keys or suitable unique constraints where business rules allow. Confirm that client-side totals and serial generation cannot create inconsistent records under concurrent use.

### P2 — Add automated quality gates

Add CI checks for JavaScript syntax, dependency/version review, and security regression tests. Include database integration tests for each role and each table. Test that a viewer cannot write even when issuing direct API requests, and that an editor cannot administer users.

## Release acceptance checklist

- [ ] RLS enabled and verified on every exposed table.
- [ ] Anonymous access denied for all business data.
- [ ] Viewer: SELECT only; all writes denied by the database.
- [ ] Editor: business writes allowed only where intended; user administration denied.
- [ ] Owner: explicitly authorized administration; cannot bypass audit logging.
- [ ] All three RPC functions reviewed and tested for authorization and privilege escalation.
- [ ] Financial multi-step operations are transactional and idempotent.
- [ ] Audit events are server-generated and tamper-resistant to ordinary users.
- [ ] MFA enabled for owner accounts and credential policy aligned.
- [ ] Backup/restore and recovery procedure tested.
- [ ] CI tests pass before merging to `main`.

## Important boundary

This document is a review baseline, not a claim that the database has been secured. Do not apply broad SQL policies blindly: the exact schema, foreign keys, role model, and existing policies must be inspected first. Never place Supabase `secret` or `service_role` keys in this browser application.
