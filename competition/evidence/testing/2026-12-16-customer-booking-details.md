# Customer booking details · 2026-12-16

Customer booking details · Owner-only deep links, filters, timeline and actions passed production browser tests across all 16 database states.

Lint, typecheck, production build and 50 Vitest tests passed. Run node --env-file=.env.local scripts/check-public-profile.mjs against a local database after building. The isolated fixture schema is removed on exit.

Edge verified the eight-stage timeline, recorded acceptance timestamp, absence of synthetic dates, action visibility over all PostgreSQL booking statuses, cross-owner, malformed and missing ID 404 responses, login return, tab membership, approval, rejection, cancellation and paid review submission. No horizontal overflow at 375, 768 and 1440 px on the pending estimate view.

The initial numeric loopback run returned HTTP 403 on approval. Using localhost consistently for the server and browser passed with unchanged origin enforcement. Payment and messaging sections reflect existing capabilities. No money movement or chat delivery tested.
