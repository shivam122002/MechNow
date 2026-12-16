# Public website and discovery · 2026-12-16

## Audit coverage checklist

| Audit finding | Existing status | Implementation | Verification |
|---|---|---|---|
| Public landing page should follow the service-first hero, search and marketplace hierarchy | Partial. The hierarchy existed, but Browse services was visually weak | Made Browse services a prominent soft CTA and kept the existing search-first structure | Pass: production build and static inspection |
| Shared select controls needed stable alignment | Partial. HeroSearch used a separate select style | Reused the shared field select styling with a fixed SVG chevron and consistent height | Pass: typecheck, lint and build |
| Location actions needed clear asynchronous and failure feedback | Partial. Only generic failure/loading text existed | Added loading/disabled state, permission denied, unavailable and timeout messages to HeroSearch and Locate | Pass: static implementation inspection. Browser permission permutations not automated |
| FAQ controls needed accessible expanded state | Missing on public FAQ details | Added client FAQ buttons with aria-expanded and aria-controls | Pass: typecheck, lint and build |
| Mobile navigation needed visual separation from hero content | Partial. Menu was an unbordered floating panel | Added z-index, border, spacing and elevated shadow | Pass: build. User visual review pending |
| Public mechanic cards needed hierarchy and truthful data | Partial. Directory showed only name, area and skills | Added verification/online status, services, stored ratings, stored starting price, reliable location indication, profile details and existing login booking action | Pass: typecheck and build. No fabricated data added |
| Empty anchors should be removed | No empty anchor was found in the inspected public components | Confirmed all inspected public links have destinations | Pass: repository scan |

## Verification

- npm run typecheck passed.
- npm run lint passed.
- npm run build passed with 14 generated pages.
- No API, database, authentication or booking backend changes were made.

## Remaining dependency

The public directory has no separate public mechanic profile route in the current application. View Profile is therefore an accessible in-card details disclosure, and Book Now continues to the existing authenticated customer flow. A dedicated public profile route can be added in a later scoped task.
