# Real-time notifications · 2026-12-17

Branch `feature/Real-Time-notifications`.

- Added migration 0009 for user-owned notifications with unread indexes and duplicate-event protection.
- Added notification creation/list/read APIs and lifecycle creation for booking requests and validated booking decisions.
- Added a NotificationBell with unread state, read actions, booking links, polling fallback and optional Socket.IO subscription.
- Added `scripts/realtime-server.mjs`. It authenticates Better Auth session cookies, assigns user and role rooms, and polls persisted notifications so database writes are not lost when websocket delivery is unavailable.
- `npm run db:migrate`, `npm run lint`, `npm run typecheck`, `npm test` (55 passed, 8 skipped) and `npm run build` passed locally.

End-to-end two-browser websocket delivery, reconnection, admin event coverage and production deployment remain pending. Socket.IO is optional until `SOCKET_IO_URL` and `NEXT_PUBLIC_SOCKET_IO_URL` are configured.
