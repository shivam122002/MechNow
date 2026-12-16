# GPS tracking checkpoint · 2026-12-17

- Added migration 0011 with one latest location per booking participant and a recent-location index.
- Added participant-authorized `GET` and `POST /api/bookings/[id]/location`. Coordinates are validated server-side and sharing is limited to active booking statuses.
- Added browser `watchPosition` sharing with 15 metre or five-second throttling, explicit permission failures and cleanup on unmount.
- Added an authorized MapLibre tracking map with distinct participant markers and polling recovery every five seconds.
- `npm run db:migrate`, `npm run typecheck`, `npm run lint` and `npm run build` passed.

Mechanic active-job embedding, Socket.IO location events, OSRM routing and ETA, stale-label UX, reconnection testing and two-browser GPS verification remain pending. No fake coordinates or public profile coordinates were added.
