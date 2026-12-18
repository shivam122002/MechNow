# MECHNOW Project Roadmap

This is the original 17-phase plan from Master_Prompt.txt. It is planning-only; live status belongs in PROJECT_PROGRESS.md. Implementation agent: Codex.

| Phase | Title | Objective and completion gate |
|---:|---|---|
| 0 | Requirements Analysis and Project Planning | Product, competition, roles, workflows, architecture, acceptance and evidence understood and traceable. |
| 1 | Project Foundation | Next.js/React/TypeScript/Tailwind, design system, env, PostgreSQL/Drizzle, migrations, logging, errors and runnable checks. |
| 2 | Authentication and Authorization | Better Auth registration, verification, reset, sessions, roles, protected routes and ownership verified. |
| 3 | Database and Core Business Modules | Profiles, vehicles, categories, bookings, estimates, payments, reviews, notifications, constraints, migrations and services verified. |
| 4 | Customer Application | Dashboard, profile, garage, discovery, location, booking, history, estimates, payment, reviews, notifications and communication journey verified. |
| 5 | Mechanic Application | Onboarding, verification, profile, catalog, area, availability, requests, estimates, progress, location and earnings verified. |
| 6 | Administrator Application | Dashboard, users, applications/documents, bookings, categories, complaints, disputes, reviews, payments, reports and settings audited. |
| 7 | Maps and Mechanic Discovery | MapLibre, pin/current GPS, search/reverse geocoding, markers, distance, routing fallback and privacy verified. |
| 8 | Booking Engine and Matching System | Eligibility, matching, accept/reject, expiry, reassignment, cancellation, concurrency and history verified. |
| 9 | Real-Time Functionality | Authenticated Socket.IO, rooms, notifications, status, estimate, chat, GPS, reconnection and polling fallback verified. |
| 10 | Service Management and Payment System | Inspection, estimate approval/revision, completion, mock/cash payment, commission, earnings, invoice preparation and review gate verified. |
| 11 | Third-Party Integrations | Email, storage, FCM, Turnstile, maps, routing, sockets and Razorpay adapters/fallbacks/provider tests verified. |
| 12 | Testing and Quality Assurance | Unit, integration, E2E, regression, accessibility, browser, build, performance and responsive evidence complete. |
| 13 | Security Review | Auth, ownership, uploads, payments/webhooks, injection, rate limits, secrets, privacy and sockets reviewed. |
| 14 | Deployment and Production Preparation | Hosting, managed DB/migrations, env, HTTPS, storage, email, realtime, monitoring, backups, restore and smoke tests complete. |
| 15 | Post-MVP Enhancements | Advanced matching, live GPS, chat, real payments, refunds, payouts, coupons, analytics, multi-city, fleets and subscriptions. |
| 16 | Mobile Application Readiness | Stable APIs, mobile auth, push, booking flows, Expo evaluation and Android/iOS tests. |

## Phase execution rules

Each phase requires implementation, server behavior, persistence where applicable, relevant tests, synchronized documentation and owner review at its boundary. A route, enum, migration or historical claim alone never satisfies completion. Dependencies follow the numeric order unless a documented later-scope task is safely implemented early.
