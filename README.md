# MECHNOW

MECHNOW is a roadside-assistance marketplace that connects customers with verified, available mechanics. Customers can discover help, create and track bookings, approve estimates, pay securely or request cash settlement, communicate with the assigned mechanic, and review completed work. Mechanics manage onboarding, services, coverage, requests, job progress and earnings. Administrators operate verification and marketplace workflows.

This repository is a Next.js modular monolith. The current product is suitable for a guided local MVP demonstration; production deployment and several payment/recovery requirements remain pending.

## Roles and main journeys

- **Customer** — profile, garage, mechanic discovery, booking, estimates, chat, live location, payment, history and reviews.
- **Mechanic** — resumable onboarding, verification, services, service area, availability, requests, active jobs, estimates, settlement and earnings.
- **Admin** — dashboard, users, mechanic applications, bookings, services, complaints, reviews, reports and audit history.

The booking lifecycle is validated on the server:

```text
REQUESTED → ACCEPTED → ON_THE_WAY → ARRIVED → ESTIMATE_PENDING
→ ESTIMATE_APPROVED → SERVICE_IN_PROGRESS → COMPLETED
```

Cancellation, rejection, payment-pending and terminal states are also handled by the existing workflow services.

## Technology

- Next.js 16 App Router, React 19 and TypeScript
- Tailwind CSS and reusable accessible UI components
- PostgreSQL with Drizzle ORM and migrations
- Better Auth with server-side roles and ownership checks
- MapLibre GL JS, OpenStreetMap/Nominatim and optional OSRM routing
- Optional Socket.IO realtime relay with HTTP polling fallback
- Mock payment provider and opt-in Razorpay test integration
- SMTP/Resend-compatible email delivery, optional OTP and Turnstile

## Requirements

- Node.js 22 or a compatible current LTS release
- npm
- PostgreSQL 14+
- A browser with JavaScript enabled; GPS features require browser location permission and HTTPS or `localhost`

## Local setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and replace the local database URL, auth secret, and provider settings. Never commit `.env.local` or provider secrets.

3. Create and apply database migrations:

   ```bash
   npm run db:generate
   npm run db:migrate
   ```

4. Start the web application:

   ```bash
   npm run dev
   ```

5. For realtime notifications, booking chat, and GPS events, start the optional Socket.IO relay in a second terminal:

   ```bash
   npm run realtime
   ```

   Configure `SOCKET_IO_URL`, `NEXT_PUBLIC_SOCKET_IO_URL`, and `SOCKET_IO_PORT` consistently. If the relay is unavailable, supported screens retain polling fallbacks.

## Environment configuration

Important variables include:

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Server-only session signing secret, at least 32 characters |
| `BETTER_AUTH_URL` | Application origin |
| `MECHNOW_EMAIL_PROVIDER` | SMTP, Resend, or the development fallback |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` | SMTP delivery settings |
| `PAYMENT_PROVIDER` | `mock` for local demo or `razorpay` for configured test checkout |
| `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET` | Server-side Razorpay test credentials |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Public Razorpay checkout key only |
| `RAZORPAY_WEBHOOK_SECRET` | Webhook verification secret when webhook support is enabled |
| `NEXT_PUBLIC_OSM_TILE_URL` | Public MapLibre tile template |
| `NOMINATIM_URL`, `NOMINATIM_USER_AGENT` | Reverse geocoding/search provider |
| `OSRM_URL` | Optional server-side road routing provider |
| `SOCKET_IO_URL`, `NEXT_PUBLIC_SOCKET_IO_URL` | Socket.IO server and browser endpoints |
| `NEXT_PUBLIC_CAPTCHA_REQUIRED` | Feature flag for Turnstile enforcement |
| `OTP_REQUIRED` | Feature flag for mobile OTP verification |

Only variables explicitly prefixed `NEXT_PUBLIC_` are intended for browser exposure. Do not place secrets in public variables.

## Important routes

### Public

- `/` — landing page
- `/find-mechanic` — public mechanic discovery
- `/mechanics/[id]` — public mechanic profile
- `/login`, `/register` — authentication and onboarding entry points

### Customer

- `/customer/dashboard`
- `/customer/find`
- `/customer/vehicles`
- `/customer/bookings`
- `/customer/bookings/[id]`
- `/customer/history`
- `/customer/reviews`
- `/customer/notifications`
- `/customer/profile`

### Mechanic

- `/mechanic/dashboard`
- `/mechanic/requests`
- `/mechanic/active`
- `/mechanic/completed`
- `/mechanic/services`
- `/mechanic/area`
- `/mechanic/availability`
- `/mechanic/earnings`
- `/mechanic/verification`

### Admin

- `/admin/dashboard`
- `/admin/customers`
- `/admin/mechanics`
- `/admin/applications`
- `/admin/bookings`
- `/admin/services`
- `/admin/complaints`
- `/admin/reviews`
- `/admin/reports`
- `/admin/audit`

All private routes use trusted server-side session, role and ownership checks.

## Test accounts

Use these accounts on the isolated, seeded test environment. Open [Sign in](http://localhost:3000/login) in separate browser profiles for each role.

| Role | Email | What to try |
| --- | --- | --- |
| Customer | `mnqa.customer01@yopmail.com` | Find a mechanic in Mumbai and request a service |
| Mechanic | `mnqa.mechanic01@yopmail.com` | Go online, accept the request and send an estimate |
| Admin | `mnqa.admin01@yopmail.com` | Review mechanic applications and booking activity |

**Password:** All three roles share the seed password, including Admin. If you have the private `test-accounts.csv` export, run this in PowerShell from the project root to display the login details locally.

```powershell
Import-Csv .\test-accounts.csv |
  Where-Object { $_.Email -in @('mnqa.customer01@yopmail.com', 'mnqa.mechanic01@yopmail.com', 'mnqa.admin01@yopmail.com') } |
  Select-Object Role, Email, Password
```

The export is excluded from Git. If you don't have it, ask the demo owner for access privately. Keep the password and terminal output out of screenshots and recordings.

## Demo walkthrough

1. Register and verify a customer account.
2. Register a separate mechanic account and complete onboarding.
3. Sign in as an existing admin and approve the mechanic application.
4. Enable the mechanic's services and availability.
5. From the customer portal, select a location, vehicle and service, then create a booking.
6. Accept and progress the booking from the mechanic portal.
7. Submit and approve an estimate.
8. Test mock payment (`PAYMENT_PROVIDER=mock`) or the configured Razorpay test checkout. Cash settlement requires mechanic confirmation.
9. Review booking chat, notifications, location sharing and the customer review flow.

Use separate browser profiles when testing customer and mechanic realtime behavior. Do not use production accounts or live payment credentials for local testing.

## Verification commands

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run test:e2e
```

`npm test` currently contains limited authored coverage, and Playwright requires its browser installation/configuration. Do not treat a no-tests-found result as feature coverage. A production build should be run in a clean workspace if local OneDrive file-locking causes `.next` cleanup errors.

## Current implementation status

The authoritative phase matrix, pending acceptance work and evidence references are maintained in [`PROJECT_PROGRESS.md`](PROJECT_PROGRESS.md). The 17-phase plan is in [`PROJECT_ROADMAP.md`](PROJECT_ROADMAP.md).

Current highlights include authenticated portals, mechanic verification, discovery maps and human-readable locations, booking lifecycle controls, mock/cash payments, Razorpay callback code, notifications, booking chat, GPS tracking, OSRM fallback routing, role-aware logo navigation, mechanic presence expiry and active-booking logout protection.

Known pending areas include durable Razorpay webhook/event reconciliation, provider capture/recovery verification, itemized estimates and invoices, complete migration recovery evidence, deployed Socket.IO verification, full cross-browser/accessibility/load coverage, and production hosting/backup/monitoring validation.

## Security and privacy

- Never commit `.env.local`, API keys, webhook secrets, passwords or personal documents.
- Roles are `CUSTOMER`, `MECHANIC` and `ADMIN`; public registration cannot create an admin account.
- Server boundaries validate payloads, workflow transitions, ownership and booking participants.
- Private verification documents and exact private coordinates are not public profile data.
- Payment amounts and roles are derived from trusted server state, not browser-submitted values.
- Mock providers are development fallbacks and must not be represented as production settlement.

## Project documentation

- [`AGENTS.md`](AGENTS.md) — engineering rules and verification policy
- [`REQUIREMENTS.md`](REQUIREMENTS.md) — consolidated product requirements
- [`SYSTEM_ARCHITECTURE.md`](SYSTEM_ARCHITECTURE.md) — current and target architecture
- [`DATABASE_DESIGN.md`](DATABASE_DESIGN.md) — schema and migration design
- [`PROJECT_ROADMAP.md`](PROJECT_ROADMAP.md) — phases 0–16
- [`PROJECT_PROGRESS.md`](PROJECT_PROGRESS.md) — evidence-based status and pending register
- [`CHANGELOG.md`](CHANGELOG.md) — development history
- [`AGENT-USAGE.md`](AGENT-USAGE.md) — Codex development record
- `competition/evidence/` — dated verification artifacts

## License

This project is private MECHNOW development software. Licensing and production distribution terms are not yet defined.
