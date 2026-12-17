# Evidence Index

- 2026-12-16 · Booking location and scheduling. [Test evidence](evidence/testing/2026-12-16-booking-location.md)

- [Booking chat](evidence/testing/2026-12-16-booking-chat.md)

- [Customer booking details](evidence/testing/2026-12-16-customer-booking-details.md)

- [Public mechanic profiles](evidence/testing/2026-12-16-public-profiles.md)

- [Backend reliability](evidence/testing/2026-12-16-backend-reliability.md)

- [Admin operations](evidence/testing/2026-12-16-admin-operations.md)

- [Mechanic service area and legacy data](evidence/testing/2026-12-16-service-area.md)

- [Booking decisions](evidence/testing/2026-12-16-booking-decisions.md)

- [Protected routes and ownership](evidence/testing/2026-12-16-access.md)

- [Mechanic workspace and direct booking checks](evidence/testing/2026-12-16-mechanic.md)
- [Global UI improvements and audit coverage](evidence/testing/2026-12-16-ui-improvements.md)
- [Public website and discovery audit coverage](evidence/testing/2026-12-16-public-discovery.md)
- [Customer portal UI audit coverage](evidence/testing/2026-12-16-customer-portal-ui.md)
- [Mechanic portal UI audit coverage](evidence/testing/2026-12-16-mechanic-portal-ui.md)
- [Admin portal UI audit coverage](evidence/testing/2026-12-16-admin-portal-ui.md)

- December 16 · scripts/check-onboarding.mjs covers the customer portal. Dashboard captures under evidence/screenshots/customer-{360,768,1440}.png use synthetic local accounts.

- [December 16 onboarding and verification](evidence/testing/2026-12-16-onboarding.md) · Edge, PostgreSQL, authentication and eligibility.

Only actual evidence is indexed. No screenshots, test reports, authenticated API traces, security results, CI, deployment, or complete demo recording exist yet.

| ID | Category | Artifact | Status |
|---|---|---|---|
| E-001 | Requirements | `Master_Prompt.txt` in repository root | Source inspected 2026-12-15 |
| E-002 | Architecture | `SYSTEM_ARCHITECTURE.md` | Planned architecture document; not implementation proof |
| E-003 | Reference | `docs/REFERENCE_REPOSITORY_AUDIT.md` | Initial code/design inspection at source commit `c02de4df6038d996abb5d2e50e5d06f469a5dffa`; browser behavior not independently tested |
| E-004 | Verification | `PROJECT_STATUS.md` | Typecheck/lint/build and local HTTP smoke outcomes recorded 2026-12-15; no tests currently exist |

Add dated artifacts only when actually produced and verified.
- Phase 0 checkpoint: verified planning artifact presence and 17 roadmap rows; local landing and shell comparison recorded in docs/REFERENCE_REPOSITORY_AUDIT.md.
- Phase 0 approved. Phase 1 public homepage now follows the local reference layout. Production build and typecheck passed. Browser comparison pending.
- Phase 1 migration verified on isolated PostgreSQL 19. Two Drizzle migration runs succeeded and the service_categories query returned zero rows. Persistent development database configuration and visual review remain open.
- Phase 1 ready for user review. Drizzle loads .env.local. Created the missing local project database and applied its initial migration. Production build passed and /api/health returned ready. Edge passed the Battery Problems search at 390 and 1440 pixels with no horizontal overflow. Screenshots: competition/evidence/screenshots/home-390.png and home-1440.png. Visual comparison awaits user review.
- Phase 2 ready for user review. Authentication migration 0001 applied. Local console-email API journey passed, including unverified login rejection, verified mechanic login, admin portal denial, logout session invalidation and password reset. Browser mechanic registration passed. Production build and TypeScript passed. Lint reported two navigation warnings. Live Resend delivery failed and remains unverified.
- Phase 2 UI review: aligned the account form shell with the local reference. TypeScript passed. All four account forms rendered in Edge at 360 and 1440 pixels without horizontal overflow.
- [Responsive and error-page polish](evidence/testing/2026-12-16-responsive-error-polish.md) · safe-area spacing, tablet layouts, route status behavior and production checks.
Implementation agent: Codex. Evidence entries are maintained by Codex from observed repository changes and verification results.

