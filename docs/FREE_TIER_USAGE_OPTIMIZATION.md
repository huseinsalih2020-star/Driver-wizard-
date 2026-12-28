# Supabase Free-tier usage optimization

## Changes in this release

- Web GPS writes are throttled to at most one point per 60 seconds. When the vehicle is stationary, a point is skipped until the 2-minute heartbeat window; movement of at least 30 metres allows the next eligible point.
- Web GPS uses a 30-second cached position allowance and a 20-second location timeout.
- Android GPS uses the GPS provider only and requests updates no more frequently than once per 60 seconds. The parallel network-provider listener was removed to avoid duplicate location callbacks.
- The manager GPS dashboard refreshes every 120 seconds instead of every 20 seconds.
- The manager dashboard caps its latest-position query at 200 rows instead of 1,500. Full route history is still fetched only when a manager explicitly opens a route.

## Expected impact

For a continuously moving vehicle, the one-minute cap reduces the theoretical maximum GPS write frequency by about 75% compared with a 15-second interval. The manager dashboard refreshes 6 times per 12 minutes instead of 36 times, an 83% reduction in polling frequency. Actual savings depend on how long the GPS page is open, device callbacks, and number of active drivers.

## Data safety

No financial, shipment, shift, or GPS history is deleted. No RLS policy, database grant, or authentication setting is weakened. GPS retention/automatic deletion is intentionally not enabled because route history may be required for operational review.

## Operational recommendations

- Keep the GPS dashboard closed when it is not being actively monitored.
- Keep offline outbox sync enabled; avoid manual repeated sync taps.
- Review Supabase Usage (Database, Egress, Storage, MAU) weekly during the beta.
- Consider a 90-day GPS retention policy only after the business confirms the required audit/history period and an archive/export path is in place.

## Validation required

CI must pass before merging. Then test one real Android device and one web driver session for shift start/end, location consent, stationary and moving updates, route rendering, and offline financial sync. Compare Supabase API logs and Usage before/after over equivalent operating periods.
