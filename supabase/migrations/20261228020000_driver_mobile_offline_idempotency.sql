-- Driver-wizard mobile offline queue idempotency
-- Apply this migration before enabling offline queue synchronization.
-- A stable UUID generated on the device prevents duplicate ledger/shipment rows
-- when a network timeout occurs after the database has committed the request.

alter table public.ledger
  add column if not exists client_request_id uuid;

alter table public.shipments
  add column if not exists client_request_id uuid;

create unique index if not exists ledger_client_request_id_uidx
  on public.ledger (client_request_id)
  where client_request_id is not null;

create unique index if not exists shipments_client_request_id_uidx
  on public.shipments (client_request_id)
  where client_request_id is not null;

comment on column public.ledger.client_request_id is
  'Device-generated idempotency key for safe mobile offline synchronization.';
comment on column public.shipments.client_request_id is
  'Device-generated idempotency key for safe mobile offline synchronization.';
