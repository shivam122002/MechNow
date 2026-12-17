# Mock payment UI checkpoint · 2026-12-17

- Added `PAYMENT_PROVIDER=mock` configuration and server-side provider guard.
- Customer `Pay securely` now posts through a client action and returns to booking details with success feedback instead of rendering the JSON API response.
- Mechanic cash confirmation uses the same in-app action and returns to mechanic booking details with confirmation feedback.
- Server-side ownership, completion-state and trusted estimate checks remain in place.
- `npm run typecheck`, `npm run lint` and `npm test` passed. Vitest reported 64 passed and 8 skipped.
