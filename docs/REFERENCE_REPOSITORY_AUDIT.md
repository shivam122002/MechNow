# UI/UX Reference Repository Audit

## Required reference
`https://github.com/shivam122002/mechnow-mechanic-marketplace-development/tree/main`

## Access and findings status
Audit status: INITIAL CODE AND DESIGN INSPECTION COMPLETE; rendered/browser behavior and tests not independently verified. The repository was fetched read-only at commit `c02de4df6038d996abb5d2e50e5d06f469a5dffa` into a temporary directory on 2026-12-15. Files inspected include README, PROJECT_STATUS, architecture, package scripts, global styles, public landing page, shared site header/footer, customer/mechanic/admin route trees, dashboards, database schema/migrations, provider/service modules, tests, and security documents. Reported verification in its PROJECT_STATUS is attributed to that document and was not rerun by this project.

Reference: [source repository](https://github.com/shivam122002/mechnow-mechanic-marketplace-development/tree/main) at commit `c02de4df6038d996abb5d2e50e5d06f469a5dffa`.

The target directory was independently inspected and contained only `Master_Prompt.txt`; it was not a Git repository. No code is copied wholesale; the reference informs information architecture and user experience.

## Reference product and implementation
- README describes a Next.js 16 App Router / React 19 / Tailwind 4 modular monolith, PostgreSQL/Drizzle, Better Auth, separate optional Socket.IO server and role-based customer/mechanic/admin portals.
- Routes cover public landing, services, mechanic search/profile, auth, customer dashboard/vehicles/bookings/notifications/settings, mechanic registration/dashboard/requests/bookings/verification/earnings, admin dashboard/users/mechanics/verifications/bookings/services/reviews/payments/reports/settings, and booking create/detail/track.
- Shared UI includes sticky public SiteHeader/Footer, portal Shell and role-specific navigation, reusable buttons/cards/badges/forms/feedback, mechanic cards/discovery, booking tables/actions/detail/tracking/chat and map/location picker components.
- Public home page centers on an availability/service-search hero, primary “Find a Mechanic” and “Become a Mechanic” actions, four-step workflow, service tiles, trust-benefit cards, testimonials, mechanic recruitment CTA and FAQs. Navigation is compact and sticky; page content uses a max-width responsive grid.
- Customer dashboard emphasizes “request help”, active booking/tracking, saved vehicles and recent activity. Mechanic dashboard emphasizes verification status, online/offline availability, incoming requests, active job and recent activity. Admin dashboard surfaces database counts and pending verification review.
- Existing primitive style uses rounded cards, clear headings, muted supporting text, responsive grids, outlined/filled actions, visible focus, reduced-motion handling and mobile portal navigation.
- Reference global CSS currently uses orange brand tokens (`#f97316`), ink `#0f172a`, canvas `#f8fafc`, and slate borders/text. The target must retain the prompt’s approved navy/teal palette; borrow hierarchy and patterns rather than its conflicting color values.
- Architecture docs and source indicate thin API route wrappers, services/domain modules, Drizzle tables, provider adapters, status state machine, matching, transaction/concurrency controls, audit/security and polling fallback. These are source observations; operational correctness remains unverified here.
- Repository contains Vitest unit/integration tests and Playwright E2E configuration and tests. PROJECT_STATUS reports prior automated results, but this inspection did not run them.

## Reusable patterns and gaps for the new project
Reuse conceptually: service-first landing narrative; role-specific dashboard priorities; sticky public navigation; compact responsive portal shell; reusable cards/badges/forms/status actions; clear step-based booking and estimate approval. Rebuild these cleanly around the target architecture and approved brand. Inspect specific API/service implementation further before relying on domain logic. Avoid copying reference UI wholesale or inheriting its orange tokens.

## Status
Repository file and design-pattern inspection completed for this initial audit. Browser rendering, accessibility behavior, runtime functionality, and the reference test claims are not independently verified. Update the audit during implementation if additional pages or source behavior are inspected.

## Local reference and Phase 0 review
The supplied Downloads copy is the primary visual baseline. Its public page uses a centered hero, search panel, customer and mechanic actions, then workflow steps, services, trust cards, testimonials, recruitment and FAQs. Its desktop portal sidebar becomes a four-item bottom navigation on small screens. Match ordering, proportions, navigation and responsive behavior using the approved navy and teal palette. The current split hero and services-before-steps order are Phase 1 differences to correct. Compare desktop and mobile renders before UI sign-off.
