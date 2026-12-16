# Public mechanic profiles · 2026-12-16

Public mechanic profiles · Directory links, profile privacy and selected mechanic booking navigation passed production Edge checks on Extra-Features.

Lint, typecheck, production build and 50 Vitest tests passed. After building, run `node --env-file=.env.local scripts/check-public-profile.mjs` with local PostgreSQL, Edge and port 3197 available. The script creates a unique fixture schema and removes it after testing.

Verified anonymous profile and directory access, 404 for pending, missing and customer records, withheld private fixture data, price, absent ratings, visible paid review aggregation excluding a hidden review, no horizontal overflow at 375/768/1440px, offline booking suppression, Better Auth login return and authenticated handoff. The selected mechanic ID and visible request form were checked without submitting a booking.

Coverage radius represents the public service area. Free-text location and GPS are reserved for matching. Approved mechanics with active compatible services remain viewable offline by link.
