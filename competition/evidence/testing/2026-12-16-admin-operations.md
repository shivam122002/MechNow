# Admin operations · 2026-12-16

Admin operations · Application and complaint decisions, account controls, category validation and audit history passed isolated checks. Lint, typecheck, production build and 48 tests passed.

Existing routes already handled application decisions, complaints opened from bookings, customer session revocation, service edits and transactional audit entries. The UI already confirmed writes and required reasons.

Shared the transition rules between UI and server. Added stale application checks, distinct reactivation history, explicit complaint transitions, UUID validation, normalized category conflict checks and clearer confirmations.

Run Vitest with MECHNOW_ADMIN_TEST=1 and MECHNOW_BOOKING_TEST=1 and local DATABASE_URL. tests/admin.test.ts uses a mocked current actor with real handlers and Drizzle queries on connection-local temporary tables. PostgreSQL search_path is restricted to pg_temp. Synthetic fixtures include pending applications, a customer session and a completed booking used to open a complaint. No real records were modified.

Verified all five application actions, offline reactivation, revoked customer session, complaint details through closure, retained resolution, category creation and editing, duplicate names, invalid transitions, missing reasons, denied roles and audit history. A DOM test verified declining suspension prevents submission. Full browser login, foreign key enforcement on temporary tables and concurrent category writes were not exercised.
