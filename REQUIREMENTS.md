# MECHNOW Requirements

## User request and source distinction
The user explicitly states this is a new project, the target has no application code to preserve, the supplied master prompt is the complete requirements source, the linked GitHub repository is the mandatory primary UI/UX reference, all 17 phases must be preserved, and development should begin after project initialization. The master prompt's generic instruction to audit existing target code is inapplicable because the target contains only the prompt. This does not waive the required audit of the separate reference repository.

## Product
On-demand vehicle repair and roadside assistance marketplace connecting customers with verified mechanics. Core path: customer registers, records a vehicle and issue/location, books service, mechanic accepts, inspects and submits an estimate, customer approves, service completes, payment is recorded, customer reviews.

## Roles
- CUSTOMER: own profile, vehicles, bookings, estimates, payment history and eligible reviews.
- MECHANIC: application and documents, admin verification, availability, assigned jobs, estimates, progress and earnings.
- ADMIN: protected user/mechanic/booking/service/review/payment/settings management with audit records. Public registration never grants ADMIN.

## MVP scope
Authentication; customer vehicles and booking; compatible verified mechanic discovery/assignment; mechanic acceptance and progress; estimate submission and customer approval; completion; mock payment records; post-completion review; admin mechanic verification and booking oversight.

## Required stack
Next.js 16, React 19, TypeScript, App Router, Tailwind, shadcn-style components, Lucide, React Hook Form, Zod, Next route handlers, modular services, PostgreSQL, Drizzle/Drizzle Kit, Better Auth. Additional named integration preferences and fallbacks are tracked in `docs/THIRD_PARTY_SERVICES.md`.

## Brand
Use Deep Navy `#12304A`, Teal Green `#00B894`, White `#FFFFFF`, Light Gray `#F5F7FA`, Dark Slate `#263746`, Muted Slate `#64748B`, Border Gray `#E2E8F0`. Logo concept: location pin, vehicle, wrench-inspired curve. Do not invent a replacement palette.

## Product qualities
Responsive, accessible, trustworthy, low-clutter, reusable; server-enforced authorization and ownership; validated booking transitions and concurrency protection; real data/actions; transparent development mocks; provider abstractions; no secrets in source.

## Source-defined phases
Keep the phase list in `PROJECT_ROADMAP.md`. The supplied prompt defines Phase 0 — Requirements Analysis and Project Planning, then Phases 1–16, totaling 17 phases.
