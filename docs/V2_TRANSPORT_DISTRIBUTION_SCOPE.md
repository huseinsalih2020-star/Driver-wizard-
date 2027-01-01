# Driver-wizard V2 — Transport & Distribution Product Scope

**Status:** Approved product direction; implementation specification in progress.  
**Baseline branch:** `main`  
**Baseline commit:** `33047923d99b1ee91a338771efb821add6bb94c2`  
**Database:** Existing Supabase project; this document does not apply any database changes.

## 1. Product decision

Driver-wizard is a specialized transport and distribution management system for companies that operate their own drivers and vehicles to move goods. It supports two operating models in the same installation:

1. **Third-party transport (النقل للغير):** The company transports a customer's goods for an agreed freight charge. The operation is billable and contributes to customer receivables and transport revenue.
2. **Internal transport (النقل الداخلي):** The company moves its own goods between company operating locations, branches, projects, or customer delivery sites. The operation is not billed as external freight to a customer. Its cost is allocated internally to the destination, branch, project, or cost center.

The two models share dispatch, vehicle, driver, load, trip, GPS, delivery, expense, and settlement workflows. Their financial treatment must remain distinct.

## 2. Compatibility and safety constraints

- Preserve the existing web application, Android driver application, Supabase project, production data, and current RLS policies wherever possible.
- Do not apply production DDL, migrations, grants, policy changes, data updates, or deletions as part of this scope document.
- Any future schema change must first be proposed as a versioned migration, reviewed against the live schema, tested on a disposable/development database, and accompanied by rollback and data-backfill plans.
- Existing shipment rows must remain readable and financially unchanged during any future migration. Never silently classify historical rows or alter historical prices.
- Driver-facing operations must continue to use the existing authenticated driver identity and server-enforced RLS. Hiding a control in the UI is not authorization.
- Preserve encrypted Android offline outbox, idempotency keys, refresh-token recovery, and retry/error classification.
- Never introduce a Supabase service-role or secret key into web or Android clients.
- No PR is merged and no production deployment is triggered by this document.

## 3. Current baseline observed

### Application

- Web client is a static Arabic RTL application in `index.html`, deployed through GitHub Pages.
- Android is a native Kotlin driver companion application.
- The driver workflow currently includes custody/ledger entries, expenses, shipment entry, shift start/end, and GPS capture.
- Android has an encrypted local outbox for supported offline operations, WorkManager synchronization, idempotency, and access-token refresh recovery.
- The web application currently includes shipment/customer/driver/vehicle views, ledger and customer payment workflows, manager GPS/shift views, and a GPS archive workflow.

### Existing public database objects

The current public schema includes the following operational tables; all were observed with RLS enabled during this read-only baseline check:

- Identity and master data: `team_members`, `drivers`, `vehicles`, `clients`, `expense_items`.
- Transport and financial activity: `shipments`, `ledger`, `driver_openings`, `opening_expenses`, `client_advances`, `client_payments`.
- Driver operations and location: `driver_shifts`, `driver_location_points`.

Existing `shipments` contains client, item description, driver, vehicle, trip count, cubic quantity, price, and generated kind fields. It does not currently contain an explicit third-party/internal transport discriminator, dispatch order, origin/destination, delivery proof, or internal cost center. The `item` value describes the transported load; it is not an inventory item master or stock balance. Existing `ledger` supports custody/expense entries and source/charge classifications. Existing shifts contain vehicle handover readings and condition fields.

This baseline is descriptive only; it is not authorization to modify the database.

## 4. Functional model

### 4.1 Shared dispatch lifecycle

1. Create a dispatch / transport order.
2. Select operating model: third-party or internal.
3. Record load, quantity, unit, origin, destination, planned date, and instructions.
4. Assign driver and vehicle.
5. Record loading and departure.
6. Track the trip and capture location while the driver has consented and the shift is open.
7. Record delivery outcome, delivered quantity, shortages/returns, recipient evidence, and completion time.
8. Close the dispatch and reconcile driver custody and expenses.
9. Calculate operational cost and produce the appropriate financial result.

A dispatch may contain one or more trips/stops in a later iteration; the first implementation must not assume that one dispatch always equals one vehicle trip.

### 4.2 Third-party transport

Required business data:
- Customer and customer delivery location.
- Freight pricing basis (for example per trip, cubic meter, ton, kilometer, or agreed fixed amount).
- Agreed rate and calculated freight amount.
- Delivery status and proof of delivery.
- Customer receivable / collection linkage.

Financial rule:
- Record freight revenue/receivable only for billable third-party work.
- Driver custody and trip expenses remain separate from customer collections to avoid double counting.
- Customer payment reconciliation must not count cash collected by a driver twice.

### 4.3 Internal transport

Required business data:
- Internal source and destination (company operating site, branch, project, or customer delivery site).
- Optional cost center / project reference.
- Goods and quantity moved.
- Internal requestor and reason for movement.

Financial rule:
- Do not create external customer freight revenue or customer receivable.
- Capture direct operating cost and allocate it to the selected destination/cost center.
- Keep the operation visible in fleet utilization and cost reports.
- **Out of scope:** Driver-wizard does not maintain inventory balances, stock cards, item masters, warehouse receipts/issues, or stock valuation. It records the transport movement, delivered quantity, evidence, and operating cost only. Any inventory accounting remains in the company's separate inventory/ERP system, if one exists.

## 5. Proposed modules and ownership

| Module | Primary responsibility |
|---|---|
| Dispatch & transport orders | Order intake, mode, planning, assignment, status |
| Customers & freight tariffs | Third-party customers, locations, agreed rates |
| Internal destinations | Company operating locations, branches, projects, customer delivery sites, cost centers |
| Fleet | Vehicles, availability, documents, utilization |
| Drivers | Driver profile, assignment, shift, custody |
| Loads & delivery | Goods, quantity, loading, delivered/returned quantity, proof |
| Expenses & fuel | Trip costs, fuel, tolls, repairs, receipts |
| GPS & shifts | Consent, shift lifecycle, route history |
| Settlement | Custody reconciliation and driver closeout |
| Finance & analytics | Third-party revenue, internal cost allocation, profitability and KPIs |

## 6. Reporting requirements

- Third-party revenue, collections, outstanding customer balances, and gross contribution.
- Internal transport cost by branch, warehouse, project, destination, and period.
- Cost per trip, kilometer, ton, and cubic meter where the required measurements exist.
- Vehicle utilization, idle time, distance, and operating cost.
- Driver activity, delivery completion, exceptions, and settlement balances.
- Planned versus actual trip duration and delivered versus loaded quantity.
- Fuel consumption only where reliable fuel quantities and odometer readings are captured.

Reports must distinguish third-party and internal operations; combined totals may be shown only with clear separate subtotals.

## 7. Proposed implementation sequence

### Phase A — Read-only audit and test baseline
- Reconcile repository migrations with the live Supabase schema.
- Map web and Android data contracts to existing tables.
- Review current RLS policies and driver role permissions without changing them.
- Add automated tests for financial classification and existing workflow regression.
- Record unresolved physical-device tests for GPS, offline replay, and session refresh.

### Phase B — Dispatch model design
- Define the dispatch lifecycle and state transitions.
- Define pricing units and quantity semantics.
- Define internal destination and cost-center semantics.
- Decide how a dispatch relates to one or multiple trips and delivery stops.
- Produce a backward-compatible schema proposal and migration/rollback plan; do not apply it yet.

### Phase C — Web manager workflows
- Add dispatch planning, assignment, status monitoring, and delivery exceptions.
- Add customer rate handling for third-party orders.
- Add internal destination selection for internal movements.
- Add reports with separate financial treatment.

### Phase D — Android driver workflows
- Show assigned dispatches.
- Capture loading, departure, arrival, delivered/returned quantities, recipient evidence, and notes.
- Support offline capture with encrypted outbox and idempotent replay.
- Keep driver permissions restricted to their own assigned work.

### Phase E — Finance, quality, and release
- Reconcile customer freight revenue and collections.
- Reconcile driver custody, expenses, and settlements.
- Validate internal cost allocation.
- Run role-based RLS tests, negative authorization tests, regression tests, offline/retry tests, and physical-device checks.
- Release only after the exact main commit has passed web and Android CI; signed release lineage must be verified separately.

## 8. Acceptance criteria

- Existing users can log in and complete all current supported workflows.
- Existing shipment, ledger, customer payment, shift, and GPS records are unchanged.
- Every new dispatch is explicitly classified as third-party or internal.
- Internal movements cannot create customer freight revenue or customer receivables.
- Third-party dispatches require the agreed customer/pricing data before financial posting.
- Driver accounts cannot read or modify another driver's work or manager-only financial data.
- Repeated offline synchronization cannot duplicate a dispatch, shipment, ledger entry, or GPS point.
- Reports show separate third-party and internal totals and reconcile to their underlying transactions.
- No production RLS or schema change is made without a separately reviewed migration and explicit approval.

## 9. Open design decisions (must be resolved before schema work)

1. Pricing units supported for third-party freight: per trip, cubic meter, ton, kilometer, fixed amount, or configurable combination.
2. Internal destinations: warehouses only, or warehouses + branches + projects + customer sites.
3. Dispatch cardinality: one dispatch to one trip, or one dispatch may contain multiple trips and stops.
4. Delivery proof: recipient name/signature, photo, GPS stamp, or configurable combination.
5. Fuel capture: liters and odometer, or fuel percentage only at shift handover.

These decisions affect the schema and mobile workflow. They must be settled before preparing a production migration.
