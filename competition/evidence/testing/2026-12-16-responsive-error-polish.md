# Responsive and error-page polish — 2026-12-16

## Audit coverage checklist

| Audit finding | Existing status | Implementation | Verification |
|---|---|---|---|
| Fixed portal quick navigation can cover mobile content | Partial | Portal content retains bottom safe spacing for the fixed navigation | Code review; visual sign-off at requested widths pending |
| Tablet admin tables clip or crowd columns | Partial | Tables remain stacked through tablet and use overflow-safe desktop rows | Typecheck, lint and build passed |
| Avatar dropdown logout alignment | Partial | Shared logout control is full-width and text-aligned inside bordered menus | Typecheck, lint and build passed |
| Empty completed-booking labels create duplicate separators | Missing | Added filtered `joinParts` formatter in mechanic jobs | Typecheck, lint and build passed |
| Development indicator visibility | Existing framework behavior | No application change; Next development indicator is dev-only and is absent from production output | Production build passed |
| Branded 404 and 403 experiences | Missing | Added `not-found.tsx` and `forbidden.tsx` using the MECHNOW palette | Production build passed |
| Missing routes returned 404 with HTTP 200 | Partial | Invalid sections call `notFound()`, role mismatches call `forbidden()` | Production HTTP smoke required/recorded below |
| Error and empty states lack visual hierarchy | Partial | Improved admin alerts/reports and branded error panels | Typecheck, lint and build passed |

## Verification

- `npm run typecheck` PASS.
- `npm run lint` PASS after removing the unused navigation import.
- `npm run build` PASS in the production environment.
- Production HTTP smoke: `npm run start -- -p 3001` followed by `curl.exe -sS -D - http://localhost:3001/route-that-does-not-exist -o NUL` returned `HTTP/1.1 404 Not Found`. The response body is the branded not-found page. Authenticated wrong-role checks should confirm HTTP 403 for `forbidden()` routes.
- Responsive visual checks at 375px, 768px, 1024px and 1440px remain a user/browser checkpoint and must not be marked complete until reviewed.

## Remaining dependency

Authenticated 403 verification requires a signed-in account with a different role. No business logic or API contracts were changed.
