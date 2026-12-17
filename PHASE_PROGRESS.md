# MECHNOW phase progress

Phase 2 · Customer and mechanic setup layout improved and checked at four widths. [Evidence](competition/evidence/testing/2026-12-17-onboarding-layout.md)

Updated 2026-12-17 · Active checkpoint **Phase 2 — Authentication and Authorization**.

Use this file for current progress. The master prompt defines scope. PROJECT_ROADMAP.md retains historical checkpoints. UI waves are work within phases. The phase table records delivered scope separately from acceptance. Only Phases 0 and 1 have recorded completion (2/17). This count measures sign-off, not effort.

| Phase | Status | Delivered or evidenced | Remaining before sign-off |
|---|---|---|---|
| 0 Requirements Analysis and Project Planning | Complete | Requirements, architecture, acceptance criteria, reference audit, evidence structure | Maintain evidence as scope evolves |
| 1 Project Foundation | Complete | Next.js, TypeScript, Tailwind, PostgreSQL, Drizzle, migrations, shared layouts, build and health checks | Maintain passing checks |
| 2 Authentication and Authorization | Active | Better Auth, separate registration, verification, reset, roles, session and ownership guards | Local checks passed. Live checks and user acceptance pending |
| 3 Database and Core Business Modules | Partial | 12 migrations through 0011, profiles, vehicles, services, bookings, reviews, messages, notifications, payment and GPS records | Verify fresh install, constraints, financial consistency, estimate breakdown and recovery |
| 4 Customer Application | Partial | Dashboard, garage, discovery, scheduling, booking detail, chat, review and notification UI | Verify uninterrupted customer journey through settlement and review, location fallback and live tracking |
| 5 Mechanic Application | Partial | Onboarding, approval, availability, job progression, estimates, earnings, photo, service area | Verify live requests, two-device tracking, settlement and revision journey |
| 6 Administrator Application | Partial | Accounts, applications, private documents, complaints, service categories, moderation, reports and audit | Payment oversight, settings, alert coverage and final permissions checks |
| 7 Maps and Mechanic Discovery | Partial | MapLibre, pin selection, geocoding, filters, coverage markers and distance | Verify live providers and physical GPS, road routing, ETA and failure cases |
| 8 Booking Engine and Matching System | Partial | Direct assignment, eligibility, transitions, cancellation, revision, audit and race checks | Expiry, reassignment, unanswered requests and concurrency regression |
| 9 Real-Time Functionality | Partial | Notification sockets, persisted chat and GPS with polling | Booking rooms and event delivery, session revocation, reconnect, missed events and stale GPS checks |
| 10 Service Management and Payment System | Partial | Estimate approval, service completion, mock and cash records, commission and ledger | Itemized estimates, invoice, provider isolation, payment return UI, failure and duplicate settlement checks |
| 11 Third-Party Integrations | Partial | Resend, optional OTP, map and socket code | Verify credentials and delivery, storage, push, bot protection, OSRM, sandbox provider setup and documentation |
| 12 Testing and Quality Assurance | Partial | Vitest, isolated PostgreSQL tests, production Edge scripts and responsive sweep | Run opt-in DB suites, cross-browser, accessibility, load and complete journey checks |
| 13 Security Review | Partial | Server guards, role and resource checks, upload protections, threat model | Close security checklist, rate limits, tokens, uploads, socket, payment, webhook and secret review |
| 14 Deployment and Production Preparation | Pending | Local production builds and migration evidence | Hosting, HTTPS, database, storage, email, realtime, monitoring, backups, restore and production smoke tests |
| 15 Post-MVP Enhancements | Deferred | Early GPS, chat and analytics work | Advanced matching, live payments, refunds, payouts, coupons, multi-city, fleets and subscriptions |
| 16 Mobile Application Readiness | Pending | Responsive web coverage | Mobile API contracts, authentication, push, booking flows, Expo evaluation and Android/iOS tests |

## Phase 2 acceptance log

- [x] Local account registration, verification, login, logout and reset flows previously exercised. See [onboarding](competition/evidence/testing/2026-12-16-onboarding.md).
- [x] Server role checks, safe destinations and ownership coverage. See [access](competition/evidence/testing/2026-12-16-access.md) and [portal checks](competition/evidence/testing/2026-12-17-ui-blueprint-wave3.md).
- [x] Verified reset throttling, session revocation, reset token replay rejection and public admin role denial. [Phase 2 evidence](competition/evidence/testing/2026-12-17-phase2-auth.md)
- [x] Added Better Auth Turnstile with server hostname checks. Mocked provider tests passed missing, incorrect, wrong-host and valid responses.
- [x] Local mail capture and simulated OTP success, rejection and outage tests passed. Login screens and three portal logins passed.
- [x] SMTP selected and authenticated over STARTTLS. [Verification record](competition/evidence/testing/2026-12-17-phase2-smtp.md)
- [x] CAPTCHA and customer OTP are independently configurable and currently disabled. Live challenge checks deferred until enabled.
- [ ] Confirm verification and reset email arrival in an authorized inbox. Review production proxy and shared throttling during deployment.
- [ ] Record final test evidence and user acceptance before Phase 3.

## Maintenance

For every meaningful task update its row, checklist and dated evidence alongside PROJECT_STATUS.md, TASKS.md and CHANGELOG.md. Record blockers, skipped checks and dependencies. At each phase boundary stop for user testing. Advance only after acceptance. Never infer completion from a route, enum or migration alone.

## Supporting evidence

- [Booking reliability](competition/evidence/testing/2026-12-16-backend-reliability.md), [chat](competition/evidence/testing/2026-12-16-booking-chat.md), [admin workflows](competition/evidence/testing/2026-12-16-admin-operations.md)
- [GPS](competition/evidence/testing/2026-12-17-gps-tracking.md), [notifications](competition/evidence/testing/2026-12-17-realtime-notifications.md), [discovery and bookings](competition/evidence/testing/2026-12-17-ui-blueprint-wave2.md)
- [UI follow-up](competition/evidence/testing/2026-12-17-ui-followup.md), [MVP criteria](docs/MVP_ACCEPTANCE_CRITERIA.md), [security checklist](docs/SECURITY_CHECKLIST.md), [submission checklist](competition/SUBMISSION_CHECKLIST.md)
