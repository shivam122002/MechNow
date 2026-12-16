# Third-Party Services

| Service | Intended use | Provider/fallback | Status |
|---|---|---|---|
| Better Auth | Credentials, sessions, verification, reset | Auth adapter; no bypass fallback | Planned |
| Resend | Email | Console development provider | Planned |
| Cloudinary | Images and private mechanic files | Private local development storage | Planned; document access controls |
| MapLibre + OSM | Booking pin selection | Manual address fallback | Tile requests reveal the viewed area to OSM. No address sent for geocoding. |
| Nominatim | Geocoding | Manual address fallback; respect usage policy | Planned |
| OSRM + Turf.js | Routes/distance | Straight-line distance fallback where clearly labeled | Planned |
| Socket.IO | Realtime | Polling fallback | Planned; persistent server may be separate |
| Firebase Cloud Messaging | Push | In-app/email notification fallback | Planned |
| Cloudflare Turnstile | Bot protection | Disabled only in local development | Planned |
| Razorpay | Payment preparation | Clearly labeled mock provider for MVP | Planned; production payments unverified |

No credentials or external integrations are configured. Never place secrets in source control. Record configured, missing-credential, mock, and externally verified status separately in `docs/INTEGRATION_STATUS.md`.
