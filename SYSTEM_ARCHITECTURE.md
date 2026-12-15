# System Architecture

## Target architecture
Modular monolith using Next.js 16 App Router, React 19 and TypeScript. Route handlers expose API operations; shared Zod validation and error handling guard boundaries; business services enforce workflow rules; Drizzle repositories provide PostgreSQL persistence. UI components do not own business rules.

## Planned layers
- Presentation: App Router pages, layouts and reusable accessible components.
- API: route handlers with authenticated session, role and ownership checks.
- Application: customer, mechanic, admin, booking, estimate, payment and review services.
- Providers: Better Auth, Resend, Cloudinary, maps/OSRM, Socket.IO, FCM, Turnstile and payment adapters with explicit development fallbacks.
- Persistence: PostgreSQL plus Drizzle schema/migrations, constraints and transactional state changes.

## Booking transaction boundary
Booking transitions are explicit and validated in server services. Assignment/acceptance must use a database transaction and a uniqueness/conditional update strategy so concurrent mechanics cannot claim the same job. Persist status history and estimate approval history.

## Deployment
Next.js host plus managed PostgreSQL. Persistent Socket.IO requires a separate persistent Node process if the selected host is serverless; use polling fallback. Private files require access-controlled storage. Exact hosting remains undecided pending implementation and operational needs.

## Current state
Architecture is planned, not implemented or verified. See `PROJECT_ROADMAP.md` and `PROJECT_STATUS.md`.
