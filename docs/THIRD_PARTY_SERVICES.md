# Third-Party Services

| Service | Intended use | Provider/fallback | Status |
|---|---|---|---|
| Better Auth | Credentials, sessions, verification, reset | Auth adapter; no bypass fallback | Planned |
| Resend | Email | Console development provider | Planned |
| Cloudinary | Images and private mechanic files | Private local development storage | Planned; document access controls |
| MapLibre + OSM | Booking pin selection | Manual address fallback | Tile requests reveal the viewed area to OSM. No address sent for geocoding. |
| Nominatim | Reverse geocoding and address search | Manual address fallback; throttled server proxy and cached results | Configured locally, live verification pending |
| OSRM + Turf.js | Routes/distance | Straight-line distance fallback where clearly labeled | Planned |
| Socket.IO | Realtime | Persisted notification polling fallback | Optional standalone server via `npm run realtime`; deployment verification pending |
| Firebase Cloud Messaging | Push | In-app/email notification fallback | Planned |
| Cloudflare Turnstile | Bot protection | Disabled only in local development | Planned |
| Razorpay | Payment preparation | Clearly labeled mock provider for MVP | Planned; production payments unverified |

No credentials or external integrations are configured. Never place secrets in source control. Record configured, missing-credential, mock, and externally verified status separately in `docs/INTEGRATION_STATUS.md`.
