# MECHNOW Project Roadmap

Implementation agent: Codex. Historical and current roadmap entries are maintained from verified repository work.

Phase 2 · Customer and mechanic setup layout improved and checked at four widths. [Evidence](competition/evidence/testing/2026-12-17-onboarding-layout.md)

Phase 2 · SMTP authentication passed. Optional CAPTCHA and OTP checks are off. User confirmed inbox delivery. [Evidence](competition/evidence/testing/2026-12-17-phase2-smtp.md)

The [phase tracker](PHASE_PROGRESS.md) supersedes historical status counts below. Phase 2 accepted following user-confirmed SMTP inbox delivery. Phase 3 is active. [Core database checks](competition/evidence/testing/2026-12-17-phase3-core.md) [Evidence](competition/evidence/testing/2026-12-17-phase2-auth.md)

UI blueprint follow-up verified within the existing phases. Live integration checks remain open. [Follow-up evidence](competition/evidence/testing/2026-12-17-ui-followup.md)

Wave 3 portal experience checkpoint reached. The 17 development phases remain unchanged. [Wave 3 evidence](competition/evidence/testing/2026-12-17-ui-blueprint-wave3.md)

UI blueprint Wave 2 reached user review within the existing roadmap. Discovery, booking review and mechanic job details have browser evidence. No phase advanced. [Evidence](competition/evidence/testing/2026-12-17-ui-blueprint-wave2.md)

Live GPS tracking checkpoint in progress. Secure latest-location persistence and customer tracking surface are implemented. Full participant realtime and routing verification remain.

Location checkpoint in progress. Reverse geocoding, address search and structured booking location metadata are implemented. Live provider and device verification remain.

Phase 9 real-time checkpoint in progress. Persistent notifications and optional Socket.IO delivery now build on the existing polling fallback. End-to-end reconnection and deployment checks remain.

Payment checkpoint in progress. Existing estimate completion now feeds a mock payment record, cash confirmation and earnings ledger through migration 0008. Full payment and review journey verification is pending.

- Booking creation checkpoint added within the existing roadmap. Location and timing checks passed locally. Phase sign-off remains pending. [Test evidence](competition/evidence/testing/2026-12-16-booking-location.md)

Phase 9 checkpoint · Booking chat · Two-party delivery, persistence, authorization, lost-response retry and submission limits verified with separate Better Auth sessions. Migration 0006 applied locally.

Phase 4/8 checkpoint · Customer booking details · Owner-only deep links, filters, timeline and actions passed production browser tests across all 16 database states.

Phase 7 checkpoint · Public mechanic profiles · Directory links, profile privacy and selected mechanic booking navigation passed production Edge checks on Extra-Features.

Phase 8 checkpoint · Backend reliability · Duplicate creation and acceptance, assignment isolation, foreign keys and audit rollback verified on isolated PostgreSQL. Lint, typecheck, build and 50 tests passed.

Phase 6 checkpoint · Admin operations · Application and complaint decisions, account controls, category validation and audit history passed isolated checks. Lint, typecheck, production build and 48 tests passed.

Phase 5 checkpoint · Mechanic service-area consistency · Shared validation, legacy address review and booking labels passed lint, typecheck, build and 38 tests including temporary PostgreSQL fixtures.

Phase 8/10 checkpoint · Booking decisions now reuse the transition map and audit log. Lint, typecheck, build and 30 tests passed including temporary PostgreSQL tables. Browser and simultaneous transaction checks remain open.

Last updated: 2026-12-16
Total phases: 17 (Phase 0 through Phase 16)  
Completed: 3
In progress: 3. Awaiting user review: 0
Pending: 11
Blocked: 0  
Verified phase completion: 17.6%
Current work — Phase 4 customer application
Next checkpoint — Customer journey and portal acceptance

Statuses: NOT_STARTED, IN_PROGRESS, COMPLETED, BLOCKED, NEEDS_REVIEW, NOT_VERIFIED. A phase counts complete only when its acceptance criteria are implemented and verified. The source prompt defines Phase 0 and Phases 1–16, totaling 17 phases.

| # | Phase | Status | Verified progress / exit evidence |
|---:|---|---|---|
| 0 | Requirements Analysis and Project Planning | COMPLETED | Requirements, acceptance criteria and evidence structure documented; initial reference code/design audit recorded. Runtime behavior of reference remains unverified. |
| 1 | Project Foundation | COMPLETED | Next.js 16 / React 19 / TypeScript / Tailwind scaffold and reference-informed landing/search placeholder implemented; typecheck, lint, production build and HTTP smoke check run. Persistent database and readiness checks passed. |
| 2 | Authentication and Authorization | COMPLETED | Better Auth, server roles, ownership and protected routes verified. |
| 3 | Database and Core Business Modules | COMPLETED | Migration 0012, payment/invoice records, core services and user-confirmed recovery, duplicate, webhook and estimate checks recorded. |
| 4 | Customer Application | IN_PROGRESS | Dashboard, garage, discovery, request details and ownership exercised locally. Direct requests and estimate approval exercised. Paid reviews pending. |
| 5 | Mechanic Application | IN_PROGRESS | Mechanic workspace and direct job lifecycle exercised locally. Payments, live notifications and map checks remain open. |
| 6 | Administrator Application | NOT_STARTED | Protected administration and audit logging verified. |
| 7 | Maps and Mechanic Discovery | NOT_STARTED | Location, geocoding, nearby search and fallback verified. |
| 8 | Booking Engine and Matching System | NOT_STARTED | Validated state transitions and race-safe assignment verified. |
| 9 | Real-Time Functionality | NOT_STARTED | Authenticated realtime plus polling fallback verified. |
| 10 | Service Management and Payment System | NOT_STARTED | Estimates, approvals, completion and mock payment records verified. |
| 11 | Third-Party Integrations | NOT_STARTED | Provider adapters and configured/verified status documented. |
| 12 | Testing and Quality Assurance | NOT_STARTED | Unit, integration, E2E, accessibility and build checks recorded. |
| 13 | Security Review | NOT_STARTED | Threat model and security checks evidenced. |
| 14 | Deployment and Production Preparation | NOT_STARTED | Infrastructure, migration and smoke-test evidence present. |
| 15 | Post-MVP Enhancements | NOT_STARTED | Deferred enhancements from master prompt. |
| 16 | Mobile Application Readiness | NOT_STARTED | API/mobile readiness and platform evaluation evidenced. |

## MVP completion
See docs/MVP_ACCEPTANCE_CRITERIA.md and competition/evidence/testing/2026-12-16-onboarding.md. Full marketplace journey pending.

## Current blockers
- Local UI reference inspected. Phase 0 approved.
- Competition workshop date/deadline is not supplied; no calendar deadline is assumed.


- Phase 1 migration verified on isolated PostgreSQL 19. Two Drizzle migration runs succeeded and the service_categories query returned zero rows. Persistent development database configuration and visual review remain open.

Phase 1 ready for user review. Drizzle loads .env.local. Created the missing local project database and applied its initial migration. Production build passed and /api/health returned ready. Edge passed the Battery Problems search at 390 and 1440 pixels with no horizontal overflow. Screenshots: competition/evidence/screenshots/home-390.png and home-1440.png. Visual comparison awaits user review.

- Phase 2 UI review: aligned the account form shell with the local reference. TypeScript passed. All four account forms rendered in Edge at 360 and 1440 pixels without horizontal overflow.
