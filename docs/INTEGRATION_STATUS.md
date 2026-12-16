# Integration Status

Mapping entry updated 2026-12-16. Other entries reflect earlier checkpoints.

| Integration | Code | Configured | External verification | Notes |
|---|---|---|---|---|
| Better Auth | NOT_STARTED | NO | NO | Required server-side roles and ownership |
| PostgreSQL / Drizzle | NOT_STARTED | NO | NO | No schema or database connection yet |
| Resend | NOT_STARTED | NO | NO | Console fallback planned |
| Cloudinary | NOT_STARTED | NO | NO | Protect mechanic documents |
| MapLibre / OSM / Nominatim | Booking pin picker and address lookup | YES | NO | Nominatim proxy uses caching, one-second throttling and manual fallback. Live provider verification pending. |
| Socket.IO | PARTIAL | Optional | NO | Authenticated standalone server and persisted polling reconciliation implemented. Configure SOCKET_IO_URL and NEXT_PUBLIC_SOCKET_IO_URL for websocket delivery. |
| Firebase Cloud Messaging | NOT_STARTED | NO | NO | Optional push provider |
| Turnstile | NOT_STARTED | NO | NO | Local dev handling required |
| Razorpay | NOT_STARTED | NO | NO | MVP uses explicitly marked mock only |

Do not interpret a planned provider interface as a working integration.
- Phase 2 ready for user review. Authentication migration 0001 applied. Local console-email API journey passed, including unverified login rejection, verified mechanic login, admin portal denial, logout session invalidation and password reset. Browser mechanic registration passed. Production build and TypeScript passed. Lint reported two navigation warnings. Live Resend delivery failed and remains unverified.
