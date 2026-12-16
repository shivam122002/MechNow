# Mechanic service area · 2026-12-16

Mechanic service-area consistency · Shared validation, legacy address review and booking labels passed lint, typecheck, build and 38 tests including temporary PostgreSQL fixtures.

## Safe backfill strategy

Read-only local counts found 14 mechanic profiles with location, radius and detail. Two had a nonblank address. None had a nonblank GPS point. No existing rows were modified.

Keep profiles.data.address authoritative. Where blank, show detail for Workshop / Garage and Individual Mechanic as an editable suggestion. A mechanic must review and save it to populate address. Mobile Mechanic detail represents a vehicle. Leave missing addresses blank and require entry. Never infer from city, radius or GPS. Retain original detail and unrelated JSON fields. No bulk migration required.

Blank GPS submissions retain valid saved coordinates. Changes to an existing GPS-backed base, service area or point require explicit confirmation. No geocoding was performed.

## Verification

Run Vitest with MECHNOW_BOOKING_TEST=1 and local DATABASE_URL. tests/service-area.test.ts uses an isolated PostgreSQL temporary profiles table, a mocked authenticated actor and real onboarding and service-area write paths. Covered new onboarding, legacy prefill, blank rejection, GPS preservation, stale revision, input validation and label formatting. Browser checks remain pending.
