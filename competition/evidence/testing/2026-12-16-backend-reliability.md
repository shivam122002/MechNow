# Backend reliability · 2026-12-16

Backend reliability · Duplicate creation and acceptance, assignment isolation, foreign keys and audit rollback verified on isolated PostgreSQL. Lint, typecheck, build and 50 tests passed.

Run Vitest with MECHNOW_RACE_TEST, MECHNOW_ADMIN_TEST and MECHNOW_BOOKING_TEST set to 1 and local DATABASE_URL loaded. The race test creates a random local schema, applies migrations 0000–0005 there and removes that test schema in cleanup. Authentication is stubbed. PostgreSQL constraints, Drizzle transactions and independent connections are real.

- Duplicate vehicle booking submissions returned 200 and 409. A different customer received 404.
- Acceptance returned 200 and 409 for the assigned mechanic and 404 for a rival. One acceptance audit entry was recorded.
- Invalid owner, mechanic and vehicle references failed with 23503. A forced audit constraint failure rolled back the booking update.
- Tested malformed and duplicate fields, invalid filters, pagination, a forged payment state and visible paid reviews.
- Discovery shows up to ten recent comments with totals calculated over all eligible reviews. Database batches use 200 rows. Full portal collections still accumulate in memory.
- Payment statuses exist. Separate payment and earnings writes do not exist. Cross-ledger consistency remains unverified.
