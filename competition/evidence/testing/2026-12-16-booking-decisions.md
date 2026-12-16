# Booking decisions · 2026-12-16

Booking decisions now reuse the transition map and audit log. Lint, typecheck, build and 30 tests passed including temporary PostgreSQL tables. Browser and simultaneous transaction checks remain open.

With MECHNOW_BOOKING_TEST=1 and the local DATABASE_URL loaded, Vitest ran four files. The PostgreSQL test copied the booking and audit table definitions into temporary tables and exercised completion, assignment denial, rejection, same-price revision, stale and duplicate approval, stored amount integrity, cancellation history and blocked acceptance after cancellation. Unit checks cover cancellation eligibility, missing reasons and invalid advances.

Rejection returns the job to ARRIVED. The mechanic bell counts revisions on page load. Cancellation is allowed from REQUESTED through ESTIMATE_APPROVED on the main path. No migration required.
