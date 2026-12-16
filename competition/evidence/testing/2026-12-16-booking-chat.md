# Booking chat · 2026-12-16

Booking chat · Two-party delivery, persistence, authorization, lost-response retry and submission limits verified with separate Better Auth sessions. Migration 0006 applied locally.

No Socket.IO server, persistent notification transport or authorized call relay was configured. Active conversations poll every four seconds, backing off to eight after connection failure. Read-only history remains available to authorized participants after completion. Sending requires an approved assigned mechanic and a booking between acceptance and service completion. Each request rechecks the session and participant. History pages contain up to 50 messages. Each sender can send 15 messages per minute, limited across bookings. Text is trimmed and limited to 1,000 characters.

Production build, lint, typecheck and all 50 Vitest tests passed. Drizzle migration 0006 created an empty booking_messages table in local development. Run node --env-file=.env.local scripts/check-public-profile.mjs after building to exercise the production server in an isolated PostgreSQL schema.

Edge verified guest denial, unrelated customer denial, mechanic access revocation, bidirectional delivery, persistence after reload, read-only completion, blank and overlong input, spoofed sender rejection, rate limiting and concurrent retry deduplication. A dropped response after commit triggered the UI retry and only one message persisted. The test schema was removed in cleanup. No phone numbers were returned by the message API.
