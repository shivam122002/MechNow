# MECHNOW

Implementation agent: Codex. Development records and verification evidence are maintained by Codex and reviewed by the project owner.

On-demand mechanic booking and roadside assistance marketplace. This is a new project; the application is at the beginning of Phase 1 and its current public landing page is an initial implementation, not a completed MVP.

## Current status

Open /register for customers and /mechanic/register for mechanics. Run npm run db:migrate before starting. Development verification links appear in the local server console by default. Explicitly set MECHNOW_EMAIL_PROVIDER=resend to use configured Resend credentials in development. Keep logs private.

Optional SMS requires OTP_PROVIDER_URL and OTP_PROVIDER_TOKEN. The HTTPS endpoint receives JSON with action send or verify, phone and optional code, authenticated by bearer token. Return sent or verified as a boolean. Enforce expiry and single use at the provider.

Use a local test database with console email at localhost:3000 for node scripts/check-onboarding.mjs and its --reject variant. The scripts create synthetic accounts and briefly assign a reviewer role. Review applications at /portal/admin using an administrator account.

## Requirements and project tracking

Read [AGENTS.md](AGENTS.md), [PROJECT_ROADMAP.md](PROJECT_ROADMAP.md), [PROJECT_STATUS.md](PROJECT_STATUS.md), and [TASKS.md](TASKS.md) before continuing development. The roadmap preserves source Phases 0–16 (17 phases total). MVP acceptance criteria are in `docs/MVP_ACCEPTANCE_CRITERIA.md`.

## Local development

Requirements: Node.js 22+, npm. A local PostgreSQL database is needed when database modules are implemented; the current public landing page does not need it.

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Available checks and tools:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm run db:generate
npm run db:migrate
npm run test:e2e
```

Environment variables are validated in `src/lib/env.ts`; provider credentials are optional until the related providers are implemented. Never commit `.env` files or real credentials.

## Architecture

The target is a modular monolith: Next.js App Router UI and route handlers, TypeScript business services, PostgreSQL with Drizzle, Better Auth, and replaceable provider adapters. Realtime uses a separate persistent Socket.IO process only when implemented and required, with HTTP polling fallback. Details and open decisions are in [SYSTEM_ARCHITECTURE.md](SYSTEM_ARCHITECTURE.md) and [DATABASE_DESIGN.md](DATABASE_DESIGN.md).

## Security and evidence

Security requirements and threat model are in `docs/`. Competition lifecycle evidence is maintained under `competition/`; only actual, dated results are recorded. Current status is DEVELOPMENT IN PROGRESS.

## Phase 2 local account testing
Use /register, select customer or mechanic, then verify the address before signing in. For local development set MECHNOW_EMAIL_PROVIDER=console in the development process. Verification and reset links appear in its private terminal. Keep these links and local server logs private. The protected dashboard redirects to the signed-in user's role portal. For the repeatable API check, use a dedicated dev server on localhost:3000 with BETTER_AUTH_URL=http://localhost:3000 and console delivery, then run node scripts/check-auth.mjs. The check creates a disposable account in the local database.
