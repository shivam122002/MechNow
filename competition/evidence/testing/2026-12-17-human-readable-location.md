# Human-readable location · 2026-12-17

- Added server-side Nominatim reverse and search proxy with response caching, one-request-per-second throttling, identifying User-Agent and provider failure fallback.
- GPS and map pins now resolve to a formatted address before the location is presented as selected. Search suggestions update the marker and retain locality, city, state, postal code and landmark metadata.
- Added nullable structured `bookings.location_data` through migration 0010. Existing address-only bookings remain compatible.
- Removed raw coordinate display from customer booking details and mechanic job cards. Coordinates remain available internally for map and distance work.
- `npm run db:migrate`, `npm run lint`, `npm run typecheck`, focused location tests (13 passed) and `npm run build` passed.
- Live Nominatim availability, mobile GPS accuracy and production rate-limit behavior remain pending. The public Nominatim policy does not support unrestricted autocomplete, so provider usage is throttled and manual entry remains available.
