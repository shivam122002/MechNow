# MECHNOW Tasks

Implementation agent: Codex. Tasks are updated from actual repository changes and executed checks.

- [x] Payment mock and cash confirmation in-app return flow. [Evidence](competition/evidence/testing/2026-12-17-payment-mock-ui.md)
- [x] Add opt-in Razorpay Test Mode order creation and checkout signature verification. [Evidence](competition/evidence/testing/2026-12-17-razorpay-initial.md)
- [x] Persist verified payment references and invoice numbers for settlement records. [Evidence](competition/evidence/testing/2026-12-17-invoice-payment-records.md)
- [ ] Add printable/PDF invoice rendering and tax/billing fields after requirements are confirmed.
- [ ] Add and verify Razorpay raw-body webhook signature handling and durable event deduplication.

- [x] Phase 2 · Customer and mechanic setup layout improved and checked at four widths. [Evidence](competition/evidence/testing/2026-12-17-onboarding-layout.md)

- [x] Phase 3 accepted by project owner after migration recovery, payment duplicate/failure, webhook, recovery and estimate compatibility checks. Codex did not independently rerun the user-confirmed checks.
- [ ] Phase 4 · Complete customer journey verification across discovery, booking, estimate, payment and review.
- [x] Confirm SMTP inbox delivery and user acceptance. [Evidence](competition/evidence/testing/2026-12-17-phase2-smtp.md)

- [x] Phase 2 · Follow the [acceptance checklist](PHASE_PROGRESS.md) before advancing to Phase 3. [Evidence](competition/evidence/testing/2026-12-17-phase2-auth.md)

- [x] Verify multi-provider sorting, card-to-map focus, filter reset and account form keyboard controls. [Follow-up evidence](competition/evidence/testing/2026-12-17-ui-followup.md)

- [ ] Review Wave 3 in all three portals, including live provider behavior, keyboard focus, contrast, clipboard and PDF rendering. [Wave 3 evidence](competition/evidence/testing/2026-12-17-ui-blueprint-wave3.md)

- [ ] Wave 2 user review, multi-provider sorting and filter reset checks, live tile and GPS verification, and full visual sweep before sign-off. [Evidence](competition/evidence/testing/2026-12-17-ui-blueprint-wave2.md)

- [x] UI blueprint Wave 1 shared status/deep-link/responsive foundation. [Evidence](competition/evidence/testing/2026-12-17-ui-blueprint-wave1.md)

- [ ] Add mechanic active-job tracking, Socket.IO location events, stale/reconnect handling and two-browser GPS verification. [Test evidence](competition/evidence/testing/2026-12-17-gps-tracking.md)

- [ ] Verify live Nominatim responses, long-address rendering and GPS accuracy on mobile. [Test evidence](competition/evidence/testing/2026-12-17-human-readable-location.md)

- [ ] Run two-browser customer/mechanic realtime workflow, reconnection test and admin notification verification with configured Socket.IO URLs. [Test evidence](competition/evidence/testing/2026-12-17-realtime-notifications.md)

- [ ] Verify mock online payment, cash confirmation, duplicate events, earnings totals and paid review eligibility in browser and PostgreSQL workflow tests.

- [ ] Verify live OSM tiles and device GPS on a phone, then review scheduled requests with an assigned mechanic. [Test evidence](competition/evidence/testing/2026-12-16-booking-location.md)

- [x] Verify persistent booking communication using the polling fallback.
- [ ] Evaluate Socket.IO deployment and permitted contact options when configured.

- [x] Test booking detail ownership, login return, stage-specific actions and filters.

- [x] Verify public mechanic profiles and authenticated booking handoff with isolated accounts.

- [ ] Add end-to-end pagination for large portal collections. Verify transactional financial writes when payment and earnings persistence exists.

- [ ] Verify admin operations in a signed-in browser against a disposable test database.

- [ ] Check mobile and desktop service-area form and map with a signed-in mechanic.

- [ ] Verify revised estimates and cancellation in both portals and race service start against cancellation using independent database sessions.

- [ ] Run authenticated cross-role checks with isolated PostgreSQL fixtures on Improvements/backend.

## UI design system · Improvements/UI-Improve

- [x] Standardize native select, input, textarea, checkbox and label styling.
- [x] Add consistent focus, invalid, disabled and feedback states with accessible live regions.
- [x] Verify production build, TypeScript, lint and Vitest coverage.
- [ ] User visual review at desktop, tablet and mobile breakpoints.

## Customer portal UI · Improvements/UI-Improve

- [x] Improve dashboard KPI, booking, garage and primary-action hierarchy.
- [x] Add compact desktop and stacked mobile discovery filter layouts.
- [x] Improve booking status presentation and mobile quick-navigation spacing.
- [x] Reuse accessible FAQ, form feedback and existing destructive confirmation behavior.
- [ ] User visual review at 375px and 768px.

## Mechanic portal UI · Improvements/UI-Improve

- [x] Improve dashboard KPIs, availability emphasis, request visibility and business summary.
- [x] Improve request/job cards, stage progression and estimate presentation.
- [x] Improve completed-job and payment-state labels without adding payment behavior.
- [x] Group financial navigation while preserving the existing transactions route.
- [ ] User visual review at 375px, 768px, 1024px and desktop.

## Admin portal UI · Improvements/UI-Improve

- [x] Improve responsive tables, stacked tablet cards, status labels and touch-sized actions.
- [x] Improve dashboard KPI, operational alert and activity presentation.
- [x] Improve application documents, detail layout and audit history readability.
- [x] Preserve data-backed notification alert count without creating fake notifications.
- [ ] User visual review at mobile, tablet and desktop breakpoints.

## Public website and discovery · Improvements/UI-Improve

- [x] Improve Browse services, hero select, location feedback, FAQ controls and mobile menu separation.
- [x] Build clearer public mechanic cards from stored availability, services, ratings and prices.
- [x] Preserve existing search and filter contracts and authenticated booking route.
- [ ] User visual review of public landing and directory at desktop, tablet and mobile breakpoints.

## Mechanic portal · December 16

- [x] Apply migration 0004 and verify login, online status and role restrictions.
- [x] Exercise direct requests, rejection, single-winner acceptance, inspection, customer approval and completion.
- [x] Verify catalog changes, service radius, bio updates, mobile sections and return to an editable rejected application.
- [ ] Verify paid feedback, settlements, commissions, real GPS and notification delivery.
- [ ] Next checkpoint after user testing is a time-stamped booking event history for both portals.

## Customer portal · December 16

- [x] Verify customer login, mobile navigation, garage CRUD, address changes and protected data access.
- [x] Submit a booking request to an approved provider and check details and isolation.
- [ ] Verify map rendering with GPS, full status history, notification delivery and completed service reviews.

- [x] Verify separate onboarding paths, saved-step reload, review transitions, search restrictions and owned vehicle creation locally.
- [ ] Verify live delivery, review document handling and complete vehicle editing and removal.

## December 16 implementation plan
Reuse Better Auth sessions, existing buttons, cards and public layout. Refresh tokens and search. Add mobile contact, private profile drafts, file storage and decision history through additive migrations. Validate each submitted application on the server. Exercise both paths, approval and suspension, then continue Phase 3 with owned vehicles.

Unchecked items are not complete. Completion requires implementation and recorded verification.

## Requirements and Planning (Phase 0)
- [x] Read supplied master prompt and extract stack, brand, requirements, roadmap, tracking, evidence obligations.
- [x] Inspect target directory; confirm no existing application source or Git repository.
- [x] Inspect reference repository structure, docs, pages/components/style tokens and record file-level findings. Browser behavior and its claimed test results remain unverified.
- [x] Define MVP acceptance criteria and map the exact Phase 0–16 roadmap.

## Foundation (Phase 1)
- [x] Create Next.js/React/TypeScript/Tailwind scaffold, environment example/validation, responsive public landing page, and honest search placeholder.
- [x] Run typecheck, lint, no-tests-yet command, production build and local HTTP smoke checks; outcomes recorded in `PROJECT_STATUS.md` (typecheck/lint/build pass; test files absent).
- [ ] Establish database/Drizzle foundation and safe initial migration.
- [ ] Add shared portal layouts, error handling and structured environment configuration.

## MVP workflow
- [x] Phase 2: Better Auth email/password, verification/reset configuration, role protection and ownership checks.
- [ ] Phase 3: PostgreSQL/Drizzle core schema and migrations.
- [ ] Phase 4: customer profile, vehicles, service discovery, booking and history.
- [ ] Phase 5: mechanic onboarding, verification, availability and job lifecycle.
- [ ] Phase 6: admin dashboard, verification, user and booking management with audit log.
- [ ] Phase 7: mechanic discovery and map/geocoding fallbacks.
- [ ] Phase 8: validated booking state machine and race-safe assignment.
- [ ] Phase 9: realtime provider and polling fallback.
- [ ] Phase 10: estimate approval, service completion and mock payment records.
- [ ] Phase 11: provider abstractions and integration configuration.
- [ ] Phase 12: automated and accessibility verification.
- [ ] Phase 13: threat model and security checks.
- [ ] Phase 14: deployment preparation and smoke verification.
- [ ] Phase 15: post-MVP features (deferred).
- [ ] Phase 16: mobile readiness (deferred).
- [x] Confirmed phase list: Phase 0 plus Phases 1–16 (17 total).

## Evidence and delivery
- [ ] Responsive/error polish: user visual verification at 375, 768, 1024 and 1440px.
- [x] Initialize evidence directories and index real scaffold verification outcomes.
- [ ] Create demo script, submission checklist, and final report as functionality becomes demonstrable.
- [ ] Prepare CI, deployment, and runnable release evidence.
- [ ] User reviews Phase 0 requirements, acceptance criteria and local reference findings before Phase 1 resumes.
- Phase 0 approved. Phase 1 public homepage now follows the local reference layout. Production build and typecheck passed. Browser comparison pending.
- Phase 1 migration verified on isolated PostgreSQL 19. Two Drizzle migration runs succeeded and the service_categories query returned zero rows. Persistent development database configuration and visual review remain open.
- Phase 1 ready for user review. Drizzle loads .env.local. Created the missing local project database and applied its initial migration. Production build passed and /api/health returned ready. Edge passed the Battery Problems search at 390 and 1440 pixels with no horizontal overflow. Screenshots: competition/evidence/screenshots/home-390.png and home-1440.png. Visual comparison awaits user review.
- Phase 2 ready for user review. Authentication migration 0001 applied. Local console-email API journey passed, including unverified login rejection, verified mechanic login, admin portal denial, logout session invalidation and password reset. Browser mechanic registration passed. Production build and TypeScript passed. Lint reported two navigation warnings. Live Resend delivery failed and remains unverified.
- Phase 2 UI review: aligned the account form shell with the local reference. TypeScript passed. All four account forms rendered in Edge at 360 and 1440 pixels without horizontal overflow.
