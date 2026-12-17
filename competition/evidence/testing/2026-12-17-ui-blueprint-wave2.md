# Wave 2 · 2026-12-17

Production Edge workflow via `node --env-file=.env.local scripts/check-public-profile.mjs` using a disposable local PostgreSQL schema through migration 0011. Synthetic provider responses for booking geocoding and tiles. No production users involved.

| Finding | Existing status | Implementation | Verification |
|---|---|---|---|
| CUST-02 split map and discovery filters | Separate lists and embedded maps | Shared responsive list, approximate service areas, GPS origin, sorting and mobile sheet | Passed marker navigation and horizontal overflow checks at 375, 768, 1024 and 1440px. Multi-provider ordering, reverse highlighting and filter reset await visual checks. |
| CUST-03 mechanic cards | Different public and customer presentation | Shared cards with verification, rating, prices, service chips and actions | Passed public privacy, profile navigation and authenticated booking return. Tag overflow untested. |
| CUST-04 pre-submit review | Direct submission | Two-step drawer, labeled location controls and redirect to created ID | Passed GPS, manual pin and scheduled submissions with database assertions, location errors, customer details across 16 statuses and ownership. |
| MECH-01 notification links | Initial Wave 1 route without full workflow | Reused Jobs, server-side address restrictions, shared event timeline and read handling | Passed HTTP 200 and read checks for PAYMENT_COMPLETED, COMPLETED and CANCELLED fixtures, accepted job timestamp and two-way chat including revocation. Cash settlement itself was outside this check. |

Lint, production build and typecheck passed. Vitest passed 56, skipped 8. A repeat Next build initially failed on a OneDrive reparse directory. Preserved the partial output in node_modules/.mechnow-wave2-build-backup and rebuilt cleanly before repeating typecheck and browser tests.

No live GPS, routing ETA, live tile quality or full nine-width visual sign-off claimed. Only online providers are returned so Online First preserves the existing result order. Await user testing before the next wave.
