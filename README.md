# MECHNOW

On-demand mechanic booking and roadside assistance marketplace. This is a new project; the application is at the beginning of Phase 1 and its current public landing page is an initial implementation, not a completed MVP.

## Current status

- Phase 0 requirements and planning: in progress; master prompt, architecture, roadmap, security planning and measurable MVP acceptance criteria recorded.
- Phase 1 foundation: in progress; Next.js 16 / React 19 / TypeScript / Tailwind 4 scaffold and responsive, reference-informed public landing experience started.
- No authentication, database persistence, mechanic discovery data, booking operations, or external providers are implemented yet.
- Required UI reference inspected at commit `c02de4df6038d996abb5d2e50e5d06f469a5dffa`; findings are in `docs/REFERENCE_REPOSITORY_AUDIT.md`.
- Current brand tokens follow the approved identity: navy `#12304A`, teal `#00B894`, canvas `#F5F7FA`.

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
Use /register, select customer or mechanic, then verify the address before signing in. For local development set MECHNOW_EMAIL_PROVIDER=console in the development process. Verification and reset links appear in its private terminal. Keep these links and local server logs private. The protected dashboard redirects to the signed-in user's role portal. For the repeatable API check, use a dedicated dev server on localhost:3147 with BETTER_AUTH_URL=http://localhost:3147 and console delivery, then run node scripts/check-auth.mjs. The check creates a disposable account in the local database.
