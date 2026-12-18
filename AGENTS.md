# MECHNOW Engineering Guide

## Product and architecture
MECHNOW is a marketplace for customers, mechanics, and administrators. Required stack: Next.js 16 App Router, React 19, TypeScript, Tailwind, PostgreSQL, Drizzle, and Better Auth. Build a modular monolith with route handlers and business services; do not introduce Prisma or unnecessary microservices.

## Directories
- `src/app`: App Router routes and layouts.
- `src/components`: reusable interface components.
- `src/lib`: configuration, validation, and shared utilities.
- `src/server`: database, providers, and business services.
- `docs`: requirements, architecture, security, and reference audit.
- `drizzle`: schema migrations.
- `competition/evidence`: dated, real verification artifacts.

## Development rules
- Use approved colors: navy `#12304A`, teal `#00B894`, white, background `#F5F7FA`, body `#263746`, muted `#64748B`, border `#E2E8F0`.
- Keep all source phases 0–16. A phase is complete only with implementation and recorded verification.
- Validate input at server boundaries. Enforce roles and resource ownership on the server. Never allow public ADMIN registration.
- Use Drizzle/PostgreSQL; review migrations for safety. Keep secrets out of source control.
- External integrations require provider interfaces and explicit development fallbacks. Never represent mocks as production services.
- Keep components typed, accessible and responsive. Important controls must work or clearly state why unavailable.
- Read the roadmap, status, and tasks before each session. Update tracking and actual evidence after meaningful work.

## Commands
- `npm run dev`: start the local app.
- `npm run typecheck`: strict TypeScript check.
- `npm run lint`: ESLint.
- `npm test`: Vitest suite (currently no tests have been authored).
- `npm run build`: production build; Next worker spawning may require elevated process permission in this sandbox.
- `npm run db:generate`, `npm run db:migrate`: Drizzle commands after schema/credentials exist.
- `npm run test:e2e`: Playwright after browser tests and browser installation.

Do not claim build, lint, typecheck, or test success unless the command was actually run and passed. A no-tests-found result is not coverage.

## Next.js version notes
Before using unfamiliar Next.js APIs, read the relevant guide shipped in `node_modules/next/dist/docs/`; APIs can change between major versions. Preserve the project's custom `AGENTS.md` while following applicable framework guidance.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
At each phase boundary, report verification and give the user a chance to test. Wait for their go-ahead before advancing.
Use C:\Users\shiva\Downloads\mechnow-mechanic-marketplace-development\src as the primary UI reference for every screen. Inspect the corresponding local page before editing. Match its hierarchy, spacing, controls and responsive navigation using the approved navy and teal palette. Check both narrow mobile and desktop layouts at each UI checkpoint.

## Documentation governance
- The authoritative maintained documentation set is exactly AGENTS.md, REQUIREMENTS.md, CHANGELOG.md, AGENT-USAGE.md, DATABASE_DESIGN.md, SYSTEM_ARCHITECTURE.md, PROJECT_ROADMAP.md and PROJECT_PROGRESS.md. The original Master_Prompt.txt is preserved as a source artifact.
- Before every meaningful task, read the relevant sections of all eight documents, inspect source and evidence, and distinguish implemented behavior from plans and historical claims.
- After every meaningful Codex activity, update CHANGELOG.md and AGENT-USAGE.md. Update REQUIREMENTS.md, SYSTEM_ARCHITECTURE.md, DATABASE_DESIGN.md, PROJECT_ROADMAP.md or PROJECT_PROGRESS.md when the change affects them. Record Used-Agent: Codex and actual verification only.
- A phase or task is complete only after implementation, server/persistence checks where applicable, relevant tests, synchronized documentation and owner review. Markdown does not automatically monitor Git commits.
