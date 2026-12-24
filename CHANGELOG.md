# Changelog

## 2026-12-23 — Evidence archive exclusions

Used-Agent: Codex

Excluded local codex-evidence exports from Git and Vercel. The private transcript and reviewer archive are local snapshots.

## 2026-12-23 ? Runtime SEO and service discovery

Used-Agent: Codex

Fixed the build-time robots sitemap URL. Added FAQ, service and conditional city hubs, five guides, linked breadcrumbs, server-rendered answers and private route titles. Replaced general discovery reads for city pages with a limited SQL projection. Updated deployment and regression checks.

## 2026-12-23 — Guest discovery

Used-Agent: Codex

Preserved selected search origins across homepage navigation, filtering and refresh. Added explicit address suggestions, invalid selection feedback and map marker updates without rebuilding the map on each dataset change.

## 2026-12-23 — Technical SEO

Used-Agent: Codex

Added public metadata, social preview, sitemap, robots controls, structured data, catalogue guides and reviewed location gates. Replaced illustrative testimonials with guide links. Deferred hidden maps and scoped the global loader to the homepage to preserve public HTTP errors.

## 2026-12-22 — Demo access

Used-Agent: Codex

Documented three seeded logins and private password lookup in README.md.

## 2026-12-22 — Site icons

Used-Agent: Codex

Added the emerald MechNow wrench as a site-wide SVG favicon and 180px Apple touch icon.

## 2026-12-22 — Test account seeder

Used-Agent: Codex

Added the target-confirmed db:seed:test-users command, private Markdown and CSV exports, synthetic avatars, test approval records and discovery checks. No schema changes. TypeScript and ESLint passed. Vitest passed 101 tests with 9 skipped. Production and missing-confirmation guards rejected execution.

## 2026-12-22 — Verification email

Used-Agent: Codex

SMTP and Resend now share a responsive HTML verification email with an escaped greeting, verification button, copyable link and plain-text alternative. Password resets remain text only.

## 2026-12-19 — Error management and branded recovery

Verification: TypeScript, lint, production build, 108 Vitest tests, 11 Python tests, isolated PostgreSQL, Edge layout and local Socket.IO checks passed. Hosted and live provider verification remains pending.

Used-Agent: Codex

- Standardized failures across 16 API routes while retaining the string error field. Added classified DB failures and correlation IDs.
- Added six automotive recovery designs, trusted return navigation, local widget boundaries, field feedback and safer logout.
- Isolated optional notification inserts, added relay acknowledgement handling and translation tracing, bounded provider calls and checked Razorpay capture before settlement.
- Added recovery tests and [developer guidance](docs/ERROR_HANDLING.md). Next authInterrupts is enabled for explicit 403 responses.

## 2026-12-19 — Production deployment manual

Used-Agent: Codex

Added `DEPLOYMENT.md` with staged setup, provider checks, launch blockers, operating costs, acceptance and rollback procedures. Updated both environment examples and removed duplicate payment entries. The examples and manual cover the same 54 configuration names. No runtime changes.

## 2026-12-19 — Translation runtime fixes

Used-Agent: Codex

Isolated model loading by direction, added health and translation diagnostics, recognized common Romanized Hindi travel phrases, and improved Hindi and Marathi identification. Chat shows the saved target language and refreshes visible history after language changes. Added lazy recovery of failed translations, source-aware cache updates and a real-model browser check.

## 2026-12-19 — Optional booking and chat translation

Used-Agent: Codex

Added profile language preferences, versioned PostgreSQL translation records, a private CPU inference service, original/translation controls and failed-translation retry. Booking and chat delivery continue independently. The relay loads the app environment and verifies signed Better Auth cookies. Socket events refresh the authenticated message cursor to avoid duplicate or misattributed messages. Keep inference disabled pending access to both AI4Bharat models.

## 2026-12-19 — Mechanical loading indicators

Used-Agent: Codex

Shared gear and wrench indicators now accompany route fallbacks, pending buttons, authentication, discovery, maps, chat, notifications and admin previews. Added reduced-motion and dark styles without adding dependencies.

## 2026-12-19 — Admin record loading

Used-Agent: Codex. Removed three unused dashboard queries, paired report reads, isolated failed panels and reused the PostgreSQL pool across hot reloads. Typecheck, lint, build and two focused tests passed.

## 2026-12-19 — Responsive portal and directory pass

- Used-Agent: Codex. Compact dashboard metrics, safe-area spacing, labeled navigation, mechanic request count, mobile search sizing and location-aware distance guidance. Typecheck, lint and production build passed. Browser verification remains partial due to record-loading errors.

## 2026-12-19 — Autonomous UX audit discovery checkpoint

- Change category: Product/design audit.
- Summary: Read the complete autonomous product-design prompt and authoritative project documents, inspected the current design tokens, shared controls, customer/mechanic/admin shells, route structure and local UI reference availability.
- Finding: The application is not reachable at `http://localhost:3000` from this environment, so mandatory authenticated browser exploration and responsive visual verification remain untested.
- Used-Agent: Codex.
- Verification: `npm run typecheck` passed; `npm run lint` passed.
- No application source was changed in this discovery checkpoint.

### Browser evidence update

- Used the running `http://localhost:3000` site with installed Chrome through Playwright.
- Verified public homepage, mechanic discovery and login at 360x800 and 1440x900; no horizontal overflow was detected.
- Verified mechanic dashboard at 360x800, 768x1024 and 1440x900; no horizontal overflow was detected.
- Customer supplied credentials did not complete login; admin login was not reproducible in the final smoke run. No authenticated customer/admin claims are made.

## 2026-12-18 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Documentation reconstruction in progress

- Change category: Documentation audit and status correction.
- Summary: Created PROJECT_PROGRESS.md with all 17 phases, pending task identifiers and a reconstruction completion gate. Preserved owner acceptance separately from implementation evidence.
- Detailed findings: Payment code has no webhook endpoint, stored-order binding before checkout, provider capture lookup or durable provider event deduplication. Estimates remain aggregate amount and scope. Reopened these tasks in current progress rather than repeating unsupported completion claims.
- Affected modules: Documentation and project governance; application code unchanged.
- Used-Agent: Codex.
- Verification: Read schema, payment route/services, booking service, realtime server and existing tracking. Git inventory reports 32 commits and a non-shallow history. No application tests rerun for this documentation-only checkpoint.
- Remaining: Complete historical diff reconstruction, schema/architecture documentation, information transfer and eight-file consolidation. No obsolete documents deleted yet.

2026-12-17 - Phase 3 accepted by the project owner after user-confirmed migration, payment, webhook, recovery, and estimate checks. Phase 4 customer application is now active.

Implementation agent: Codex. Entries record repository changes; verification claims include their actual check status.

2026-12-17 - Added invoice-ready payment references and stable invoice numbers through migration 0012.

2026-12-17 - Added opt-in Razorpay Test Mode order creation and server-side checkout signature verification; mock remains the default.

2026-12-17 - Replaced native browser confirmations with the responsive accessible ConfirmDialog across customer, admin, and payment actions. See competition/evidence/testing/2026-12-17-dialogs.md.

2026-12-17 Ãƒâ€šÃ‚Â· Mock payment and cash confirmation now use in-app actions with booking success feedback.

Phase 2 accepted following user-confirmed SMTP inbox delivery. Phase 3 is active. [Core database checks](competition/evidence/testing/2026-12-17-phase3-core.md) Settlement now rejects inconsistent records and rolls back ledger conflicts.

Phase 2 Ãƒâ€šÃ‚Â· Customer and mechanic setup layout improved and checked at four widths. [Evidence](competition/evidence/testing/2026-12-17-onboarding-layout.md)

Phase 2 Ãƒâ€šÃ‚Â· SMTP authentication passed. Optional CAPTCHA and OTP checks are off. Inbox delivery remains open. [Evidence](competition/evidence/testing/2026-12-17-phase2-smtp.md)

2026-12-17 Ãƒâ€šÃ‚Â· Added [phase tracking](PROJECT_PROGRESS.md), configurable Turnstile, reset throttling, OTP outage handling, mechanic login return and local verification tests. [Evidence](competition/evidence/testing/2026-12-17-phase2-auth.md)

2026-12-17 Ãƒâ€šÃ‚Â· Improved account form accessibility and navigation feedback, reused shared admin badges and extended discovery tests. [Follow-up evidence](competition/evidence/testing/2026-12-17-ui-followup.md)

2026-12-17 Ãƒâ€šÃ‚Â· Wave 3 added notification feed parity, garage confirmation, cancellation timeline, full earnings totals, mechanic photo and verification details, admin previews, responsive tables, reports and category guards. [Wave 3 evidence](competition/evidence/testing/2026-12-17-ui-blueprint-wave3.md)

2026-12-17 Ãƒâ€šÃ‚Â· Wave 2 added shared map and list discovery, booking review and direct confirmation navigation, stage-restricted mechanic job details, recorded timelines and notification read handling. [Evidence](competition/evidence/testing/2026-12-17-ui-blueprint-wave2.md)

2026-12-17 Ãƒâ€šÃ‚Â· UI blueprint Wave 1 added shared status badges, mechanic booking detail routing, alert contrast, customer mobile clearance and admin drawer semantics.

2026-12-17 Ãƒâ€šÃ‚Â· Added booking-scoped last-known GPS persistence, participant authorization, throttled browser sharing and customer MapLibre tracking surface.

2026-12-17 Ãƒâ€šÃ‚Â· Fixed environment parsing for intentionally blank optional Socket.IO URLs. Empty values now disable the optional realtime transport without crashing module evaluation.

2026-12-17 Ãƒâ€šÃ‚Â· Added human-readable GPS reverse geocoding, throttled address search, structured booking location metadata and coordinate-safe location presentation.

2026-12-17 Ãƒâ€šÃ‚Â· Started `feature/Real-Time-notifications`. Added persistent notifications, unread/read APIs, booking lifecycle notification creation, polling fallback and an optional authenticated Socket.IO server.

2026-12-16 Ãƒâ€šÃ‚Â· Started `feature/Payment-integrations`. Added payment and mechanic earnings persistence, trusted estimate payment action, assigned-mechanic cash confirmation and financial summary data. Migration 0008 applied locally.

- 2026-12-16 Ãƒâ€šÃ‚Â· Added booking pin selection, address confirmation, scheduling and stage-based mechanic location access. Apply migration 0007 before deployment. [Test evidence](competition/evidence/testing/2026-12-16-booking-location.md)

- 2026-12-16 Ãƒâ€šÃ‚Â· Booking chat Ãƒâ€šÃ‚Â· Two-party delivery, persistence, authorization, lost-response retry and submission limits verified with separate Better Auth sessions. Migration 0006 applied locally.

- 2026-12-16 Ãƒâ€šÃ‚Â· Customer booking details Ãƒâ€šÃ‚Â· Owner-only deep links, filters, timeline and actions passed production browser tests across all 16 database states.

- 2026-12-16 Ãƒâ€šÃ‚Â· Public mechanic profiles Ãƒâ€šÃ‚Â· Directory links, profile privacy and selected mechanic booking navigation passed production Edge checks on Extra-Features.

- 2026-12-16 Ãƒâ€šÃ‚Â· Backend reliability Ãƒâ€šÃ‚Â· Duplicate creation and acceptance, assignment isolation, foreign keys and audit rollback verified on isolated PostgreSQL. Lint, typecheck, build and 50 tests passed.

- 2026-12-16 Ãƒâ€šÃ‚Â· Admin operations Ãƒâ€šÃ‚Â· Application and complaint decisions, account controls, category validation and audit history passed isolated checks. Lint, typecheck, production build and 48 tests passed.

- 2026-12-16 Ãƒâ€šÃ‚Â· Mechanic service-area consistency Ãƒâ€šÃ‚Â· Shared validation, legacy address review and booking labels passed lint, typecheck, build and 38 tests including temporary PostgreSQL fixtures.

- 2026-12-16 Ãƒâ€šÃ‚Â· Booking decisions now reuse the transition map and audit log. Lint, typecheck, build and 30 tests passed including temporary PostgreSQL tables. Browser and simultaneous transaction checks remain open.

- 2026-12-16 Ãƒâ€šÃ‚Â· Server guards now use verified Better Auth sessions, role dashboards and validated login destinations. See competition/evidence/testing/2026-12-16-access.md.

## 2026-12-16 Ãƒâ€šÃ‚Â· Global UI controls

Created branch Improvements/UI-Improve. Standardized shared form controls, fixed select text and chevron alignment, added accessible focus/invalid/disabled states, and added reusable success, warning, info and error feedback styles. No business logic, API, database or authentication code was changed for this UI task.

## 2026-12-16 Ãƒâ€šÃ‚Â· Public website and discovery

Improved the Browse services CTA, hero select, geolocation feedback states, accessible FAQ controls, mobile menu separation and public mechanic cards. Directory cards use existing verified online mechanics, services, ratings and starting prices only. Booking continues through the existing login/customer route.

## 2026-12-16 Ãƒâ€šÃ‚Â· Customer portal UI

Improved customer dashboard KPI consistency, booking cards, vehicle presentation, discovery filter layout, help FAQ controls and fixed mobile quick-navigation clearance. Existing API contracts and customer business logic were preserved.

## 2026-12-16 Ãƒâ€šÃ‚Â· Mechanic portal UI

Improved mechanic KPI and availability cards, request and completed-job hierarchy, job progression stages, estimate emphasis, mobile action spacing and grouped financial navigation. Existing workflow statuses and backend rules were preserved.

## 2026-12-16 Ãƒâ€šÃ‚Â· Admin portal UI

Improved responsive table behavior through tablet widths, status/date wrapping, touch-sized actions, dashboard KPI and alert hierarchy, application document actions, audit history, report card hierarchy and mobile admin dialog accessibility. Existing admin routes, notification count source, APIs, schemas and business logic were preserved.

## 2026-12-16 Ãƒâ€šÃ‚Â· Mechanic workspace

Added grouped navigation, availability, request and job queues, catalog, coverage, public bio, verification and revision screens. Migration 0004 defaults providers to offline. Public and customer search and direct booking now require approval and online status. Service options follow vehicle compatibility. Conditional updates protect assignment and customer estimate approval. Inspection uses ARRIVED and completion records a timestamp. Earnings and transactions explicitly await payment records.

The production build, typecheck, lint, five Vitest checks, authentication regression and both browser flows passed. See competition/evidence/testing/2026-12-16-mechanic.md for remaining checks.

## 2026-12-16 Ãƒâ€šÃ‚Â· Customer portal

Added confirmed cancellation for REQUESTED bookings. Edge verified that the owner can cancel and a second customer receives HTTP 409. Authentication regression passed.

Added a responsive customer shell, dashboard, garage, filtered discovery, profile editing, booking records and review eligibility. Migration 0003 preserves legacy vehicle fields and adds make and type. Edge covered separate customers, vehicle editing and removal, requests, approval and suspension. Dispatch and live availability are pending.

## 2026-12-16 Ãƒâ€šÃ‚Â· Registration, discovery and Phase 3 profiles
Updated public navigation and design tokens, split customer and mechanic flows, applied migration 0002, added private uploads and audited admin decisions. Added vehicle creation and listing. TypeScript, lint, build, two Vitest checks and local browser journeys passed. Scoped loading UI to discovery after an HTTP status regression. Authentication regression check passed on rerun. Live SMS and email await external validation.

## 2026-12-15 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Phase 1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Project foundation and planning
- Initialized architecture guide, project roadmap/status/tasks, requirements and security planning, competition evidence structure, and MVP acceptance criteria.
- Target directory inspection found only the supplied master prompt; no application code or Git metadata existed.
- Reference repository could not be retrieved because this environment could not connect to GitHub; UI audit is explicitly provisional.
- Database changes: none.
- Tests/build: not run; no application scaffold existed at the time of documentation initialization.
- Phase mapping correction: source defines Phase 0 plus Phases 1ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Å“16, totaling 17.
- Known issues: UI reference remains inaccessible from this environment.
- Scaffold dependency lookup: `npm view next@16 version` failed because npm is offline/cache-only and Next.js metadata is not cached; no scaffold was generated.
- Follow-up: scaffold minimal runnable app and obtain reference repository access.

## 2026-12-15 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Phase 0/1 ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â Reference audit and first runnable UI
- Inspected required GitHub reference at commit `c02de4df6038d996abb5d2e50e5d06f469a5dffa`; documented design hierarchy, portal routes, reusable components, architecture and its palette conflict in `REQUIREMENTS.md`.
- Added Next.js 16.5.1 / React 19.3.1 / TypeScript / Tailwind 4 scaffold, approved navy/teal landing page, responsive service cards and functioning location/service search submission to `/find-mechanic`.
- Added Drizzle configuration, environment example/validation and initial test/build scripts. No database schema/migration or provider workflow implemented.
- Verification: typecheck PASS; lint PASS with one config style warning; build PASS (must run outside sandbox due `spawn EPERM`); production HTTP smoke for `/` and search URL PASS; test command reports no test files. npm install reports four moderate advisories.
- Known gaps: authentication, PostgreSQL schema/persistence, real mechanic search, customer/mechanic/admin workflows, tests and full integrations remain incomplete.
- Follow-up: resolved Tailwind 4 PostCSS processing by configuring `@tailwindcss/postcss`; corrected ESLint peer alignment and removed the config lint warning. Final lint and typecheck reruns pass.
- Updated Vitest config to its native ESM form; test runner starts without config warnings and explicitly reports no test files.
- Phase 0 review checkpoint: verified five planning artifacts and all 17 roadmap rows. Compared local reference landing and portal layouts. Phase 1 paused for user testing.
- Phase 0 approved. Phase 1 public homepage now follows the local reference layout. Production build and typecheck passed. Browser comparison pending.
- Phase 1 migration verified on isolated PostgreSQL 19. Two Drizzle migration runs succeeded and the service_categories query returned zero rows. Persistent development database configuration and visual review remain open.
- Phase 1 ready for user review. Drizzle loads .env.local. Created the missing local project database and applied its initial migration. Production build passed and /api/health returned ready. Edge passed the Battery Problems search at 390 and 1440 pixels with no horizontal overflow. Screenshots: competition/evidence/screenshots/home-390.png and home-1440.png. Visual comparison awaits user review.
- Phase 2 ready for user review. Authentication migration 0001 applied. Local console-email API journey passed, including unverified login rejection, verified mechanic login, admin portal denial, logout session invalidation and password reset. Browser mechanic registration passed. Production build and TypeScript passed. Lint reported two navigation warnings. Live Resend delivery failed and remains unverified.
- Phase 2 UI review: aligned the account form shell with the local reference. TypeScript passed. All four account forms rendered in Edge at 360 and 1440 pixels without horizontal overflow.
- 2026-12-16: Responsive/error polish added safe portal spacing, tablet-friendly admin cards, aligned avatar logout menus, empty-safe booking labels, branded 404/403 pages and forbidden route handling. Production verification recorded in competition/evidence/testing/2026-12-16-responsive-error-polish.md.



## 2026-12-18 Ã¢â‚¬â€ Documentation reconstruction

- Change category: Documentation consolidation.
- Summary: Reconstructed the authoritative eight-document set from the complete master prompt, source implementation, schema, migrations, Git history and dated evidence.
- Detailed summary: Preserved historical entries and owner acceptance as history, corrected unsupported current payment claims to pending where source inspection found gaps, and recorded the 32-commit audit in AGENT-USAGE.md.
- Affected modules: Requirements, architecture, database documentation, roadmap, progress and agent governance; application code and schema unchanged.
- Used-Agent: Codex.
- Verification: Complete prompt and Master_Prompt.txt read; source and evidence inspected. Documentation validation and obsolete-file cleanup completed; Vitest worker spawning was blocked by sandbox EPERM.

## 2026-12-18 â€” Booking-scoped realtime transport

- Change category: Realtime enhancement.
- Summary: Extended the existing optional Socket.IO relay with authorized booking room joins, persisted message events, persisted location events, client reconnection listeners and periodic session revocation checks.
- Affected modules: `scripts/realtime-server.mjs`, `src/components/BookingChat.tsx`, `src/components/LiveTracking.tsx`.
- Used-Agent: Codex.
- Verification: Node syntax, typecheck and lint checks recorded after implementation; polling remains the fallback when Socket.IO is not configured.
- Limitations: Two-browser production deployment verification remains environment-dependent.

## 2026-12-18 â€” Live tracking portal completion pass

- Change category: Live location UX and realtime integration.
- Summary: Added a mechanic active-job tracking panel, participant-aware map markers and legend, direct participant connection line, freshness/transport status, and role metadata in authorized location responses.
- Affected modules: `src/app/mechanic/[section]/page.tsx`, `src/app/api/bookings/[id]/location/route.ts`, `src/components/TrackingMap.tsx`, `src/components/LiveTracking.tsx`.
- Used-Agent: Codex.
- Verification: TypeScript, lint and Socket.IO server syntax checks passed. Road routing/ETA remains unavailable because no routing provider is configured.
- Follow-up verification: Fixed MapLibre initialization ordering so initial persisted locations render after the map load event. TypeScript, lint, production build (17 routes) and realtime server syntax passed.

## 2026-12-18 â€” Tracking marker clarity

- Change category: Live tracking UI.
- Summary: Replaced subtle default pins with explicit labelled C/M markers, added participant-sharing counts, waiting states and guidance when one or both devices have not supplied GPS.
- Affected modules: `src/components/TrackingMap.tsx`, `src/components/LiveTracking.tsx`.
- Used-Agent: Codex.
- Verification: TypeScript and lint passed.

## Commit ed75eaf — 2026-12-18

- Commit message: `fix realtime tracking map and booking rooms`
- Used-Agent: Codex.
- Consolidated booking-room Socket.IO delivery, realtime chat/location subscriptions, mechanic active tracking, visible overlapping markers, MapLibre container sizing and OSM tile fallback behavior.
- Verification: TypeScript and lint passed. Production build retry was blocked by the known OneDrive `.next` unlink EPERM.

## 2026-12-18 â€” Permanent MapLibre container lifecycle fix

- Change category: Bug fix.
- Summary: MapLibre now initializes directly on the explicitly sized tracking container; the marker overlay is a sibling layer. Added canvas sizing rules so map tiles and markers share one stable stacking context.
- Affected modules: `src/components/TrackingMap.tsx`, `src/app/globals.css`.
- Used-Agent: Codex.
- Verification: TypeScript and lint passed.

## 2026-12-18 â€” Tracking map tile rendering fix

- Change category: Bug fix.
- Summary: Preserved the configured OpenStreetMap provider, added standard OSM tile-host fallbacks and forced MapLibre resize after container load so tiles render beneath the visible tracking pins.
- Affected module: `src/components/TrackingMap.tsx`.
- Used-Agent: Codex.
- Verification: TypeScript and lint passed.

## 2026-12-18 â€” Tracking marker rendering fix

- Change category: Bug fix.
- Summary: Made tracking pins fully inline-styled and applied a visual MapLibre offset for overlapping customer/mechanic coordinates without changing GPS values.
- Affected modules: `src/components/TrackingMap.tsx`.
- Used-Agent: Codex.
- Verification: TypeScript and lint passed. Production build retry encountered the known OneDrive `.next` unlink EPERM; no build success is claimed for this retry.

## 2026-12-18 â€” Tracking marker rendering fallback

- Change category: Bug fix.
- Summary: Added a map-projected HTML marker overlay synchronized with MapLibre movement, with customer/mechanic colors and overlap offsets. This guarantees visible pins when native MapLibre DOM markers are suppressed by the browser rendering path.
- Affected module: `src/components/TrackingMap.tsx`.
- Used-Agent: Codex.
- Verification: TypeScript and lint passed.



## 2026-12-18 — Optional OSRM road routing

- Change category: Feature integration.
- Summary: Added an authorized booking-scoped OSRM route endpoint and client route/ETA display. Provider failures preserve the direct-line map fallback.
- Affected modules: `src/app/api/bookings/[id]/route/route.ts`, `src/components/LiveTracking.tsx`, `src/components/TrackingMap.tsx`, `src/lib/env.ts`.
- Used-Agent: Codex.
- Verification: TypeScript and ESLint passed.

## 2026-12-18 — Customer discovery map markers

- Change category: Bug fix / UX.
- Summary: Added the customer “You are here” marker and synchronized it with the same filtered mechanic dataset used by the listing. Existing mechanic marker references remain keyed by mechanic ID, so hover and selection no longer replace the marker collection.
- Affected modules: `src/components/customer/CoverageMap.tsx`, `src/components/customer/Directory.tsx`.
- Used-Agent: Codex.
- Verification: TypeScript and ESLint passed.

## 2026-12-18 — Role-aware logo navigation

- Change category: Navigation fix.
- Summary: Authenticated logos now resolve to the trusted actor's customer, mechanic, or admin dashboard; public guest logos remain linked to `/`.
- Affected modules: `src/components/customer/Shell.tsx`, `src/components/admin/Shell.tsx`, `src/components/layout/SiteHeader.tsx`, portal route headers, and portal page callers.
- Used-Agent: Codex.
- Verification: TypeScript and ESLint passed.

## 2026-12-18 — Mechanic presence on logout and disconnect

- Change category: Reliability / security.
- Summary: Added a server-side logout presence endpoint, multi-session-aware offline handling, and Socket.IO disconnect expiry for stale mechanic availability. Discovery and booking eligibility continue to use the existing `profiles.online` source of truth.
- Affected modules: `src/app/api/presence/logout/route.ts`, `src/components/Logout.tsx`, `scripts/realtime-server.mjs`.
- Used-Agent: Codex.
- Verification: TypeScript, ESLint, and realtime-server syntax checks passed.

## 2026-12-18 — Presence status freshness

- Change category: Reliability.
- Summary: Forced mechanic discovery to remain dynamic and made the logout presence request explicitly include credentials and bypass browser caching. The endpoint now reports whether the mechanic was taken offline and how many active sessions remain.
- Used-Agent: Codex.
- Verification: Pending after this diagnostic adjustment.

## 2026-12-18 — Active booking logout protection

- Change category: Security / workflow reliability.
- Summary: Added server-side logout eligibility checks and reusable dialogs for customer pending requests and accepted/ongoing services. Blocked logout preserves the session and active presence; allowed logout retains the existing mechanic offline transition.
- Affected modules: `src/server/logout-protection.ts`, `src/app/api/presence/logout/check/route.ts`, `src/app/api/presence/logout/route.ts`, `src/components/Logout.tsx`.
- Used-Agent: Codex.
- Verification: TypeScript and ESLint passed.

## 2026-12-18 — Repository README

- Change category: Documentation.
- Summary: Added `README.md` with an implementation-accurate local setup guide, role journeys, environment reference, routes, demo walkthrough, verification commands, security guidance, known limitations and project-document links.
- Used-Agent: Codex.
- Verification: `git diff --check` passed.


## 2026-12-24 - Hybrid discovery

Used-Agent: Codex

Added optional OpenStreetMap repair listings to guest and customer discovery, shared map selection, attribution, bounded provider caching, conservative deduplication and external ID booking guards. No schema changes. TypeScript, lint and production build passed. Vitest passed 114 with 9 skipped. Edge with controlled Overpass responses showed two registered and two external results, external-only results, contact and directions controls, marker selection, 375px layout, authenticated booking dialog and registered fallback on outage. Discovery regression passed manual search, filters, reset, simulated GPS and Pune/Mandsaur geocoding. Live Overpass probes returned HTTP 504. Live listings, full booking submission and production capacity remain unverified. Pending owner review.

## 2026-12-24 - Live external discovery diagnostics

Used-Agent: Codex

Changed Overpass to bounded indexed searches and explicit form encoding with HTTP diagnostics. Configured local primary and fallback providers. Real localhost API returned 200 with 38 external results in Pune and zero near Mandsaur at 10 km. Mandsaur at 50 km returned 503 after upstream 504 responses. Six focused tests passed. TypeScript and targeted lint produced no errors. Wider searches and public provider reliability remain open.

## Google Places demo evaluation - 2026-12-24

Used-Agent: Codex

Added opt-in development-only car repair search, separate attributed Google results, external booking guards and Drizzle migration 0014 for shared daily admission. Registered and OSM discovery remain independent. Production build succeeded. TypeScript and lint reported no errors. Vitest passed 128 tests with 9 skipped. Isolated PostgreSQL 19 migration test admitted 80 of 100 concurrent attempts and denied 20. No live Google requests or changes to the configured database. Pending owner review, target development migration, unbilled demo credential and live browser verification.

## Local discovery verification - 2026-12-24

Used-Agent: Codex

Re-enabled the local external discovery master switch after both demo flags were enabled. Verified the guest directory HTML includes the Google search button. One live Mandsaur search via the local API returned HTTP 200, status ok and 20 Google listings at the configured 50 km radius. No listing contents recorded. Visual and authenticated browser verification remain pending.

## Unified mechanic search - 2026-12-24

Used-Agent: Codex

Eligible submitted searches trigger Google once, show attributed listings below the directory and fall back to OSM without a provider-specific warning. Edge with mocked providers verified homepage, desktop (1440px), mobile (375px) and reload behavior. 22 focused tests, lint, production build and typecheck passed. Authenticated portal and live Google were not retested in this pass.

## 2026-12-24 - App Router favicon assets

Used-Agent: Codex

Centralized the emerald wrench icon links in root metadata and retained the previous public SVG and Apple URLs. Production build passed. Local production HTTP checks returned 200 and expected MIME types for all six paths. Decoded ICO sizes 16, 32, 48 and 256. Edge at 1440 and emulated 390 pixels showed four unique link declarations and preserved canonical, Open Graph and Twitter image tags. Physical mobile, deployment and Google Search appearance remain unverified.

## 2026-12-24 - Release preparation

Used-Agent: Codex

Grouped the verified hybrid discovery, quota migration, tests and favicon work for main. Local credentials remain excluded. Deployment and Google Search recrawl are separate checks.

## 2026-12-24 - Discovery provider resilience

Used-Agent: Codex

Unified partial responses with independent registered discovery, demo-safe Google fallback, endpoint-specific Overpass cooldown and correlated failure logs. Passed 28 focused tests, lint, TypeScript and production build. Local production smoke with simulated 504s returned HTTP 200 with two registered mechanics on both initial failure and open circuit. Public Vercel directory reported Google disabled before deployment. Private production credentials, quota, operator health and post-deployment behavior remain unverified.

## 2026-12-24 - Favicon and canonical hostname

Used-Agent: Codex

Live www homepage and icon probes returned 200, but both hosts served the homepage and all 17 sitemap URLs used the apex. Rendered a 512px wrench PNG from the original SVG, reused ICO and Apple assets and consolidated public SEO routes on www. Production build, five SEO tests and targeted lint passed. Local production checks verified three icon links, 200 image responses, apex 308 redirects, canonical, social metadata and 17 www sitemap entries. Deployment and Google recrawl remain pending.
