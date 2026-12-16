# Booking location and scheduling · 2026-12-16

Migration 0007 added nullable service_point and scheduled_at to bookings and ran locally. Existing rows remain address-only with no scheduled time.

- npm run build, npm run typecheck and npm run lint passed.
- Vitest with MECHNOW_BOOKING_TEST, MECHNOW_RACE_TEST and MECHNOW_ADMIN_TEST enabled passed 62 tests in 9 files. Coverage includes invalid pins, coverage radius, schedule validation and mechanic visibility before acceptance, during service and after completion.
- node --env-file=.env.local scripts/check-public-profile.mjs passed against local production with isolated PostgreSQL fixtures. Headless Edge submitted GPS and scheduled requests at 375px and a manual map pin at 768px. Database assertions checked the address, pin and time including 13:30 IST stored as 08:00 UTC. Simulated permission denial, timeout and unavailable states passed.
- Browser tests used controlled geolocation and stubbed raster tiles. Live tile delivery and physical GPS accuracy remain unchecked. Customers enter or confirm the address themselves. No reverse lookup, route estimate or reserved appointment slot is implied.

