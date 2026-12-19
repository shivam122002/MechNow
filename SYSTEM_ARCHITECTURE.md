# MECHNOW System Architecture

## Current MVP architecture

Loading feedback (2026-12-19, Used-Agent: Codex) uses App Router loading boundaries and shared components in src/components/ui/Loader.tsx. Route fallbacks use the full signature or a page skeleton. Local operations own their pending state and render section, inline or button indicators. MapLoading.tsx observes MapLibre readiness separately from tracking and routing.

Drizzle reuses a process-local PostgreSQL pool across development reloads (10 connections, 8-second acquisition timeout). Admin dashboard and report reads run in pairs. Failed panels show unavailable data and log the panel name and error code without SQL or parameters.

MECHNOW is a Next.js 16 App Router modular monolith. React/TypeScript pages and reusable components call route handlers and server services. Better Auth owns sessions; Drizzle uses PostgreSQL; boundary validation and service checks enforce rules. An optional Node Socket.IO process polls persisted notifications; HTTP polling is the fallback. No microservice split is implemented.

~~~mermaid
flowchart LR
 B[Customer / Mechanic / Admin browser] --> N[Next.js App Router]
 N --> UI[Layouts and reusable components]
 N --> API[Route handlers]
 API --> A[Better Auth + access checks]
 API --> S[booking, profile, work, admin, payment, message services]
 S --> D[Drizzle ORM]
 D --> P[(PostgreSQL)]
 S --> X[SMTP / Nominatim / Razorpay optional]
 R[Optional Socket.IO relay] -. persisted notification polling .-> P
 B -. HTTP polling .-> API
~~~

Presentation is under src/app and src/components; APIs under src/app/api; services under src/server; persistence under src/db and drizzle/migrations; shared validation/config under src/lib. Current integrations are Better Auth, SMTP/Resend-compatible mail, optional Turnstile/OTP, Nominatim, MapLibre, optional Socket.IO notifications, mock payment and opt-in Razorpay callback.

### Authentication flow

~~~mermaid
sequenceDiagram
 participant U as User
 participant A as App/API
 participant B as Better Auth
 participant D as PostgreSQL
 U->>A: protected request
 A->>B: validate session cookie
 B->>D: session/user lookup
 D-->>B: role, verification, restriction
 B-->>A: actor or null
 A->>A: role + ownership + workflow checks
 A-->>U: result, 401, 403 or 404
~~~

### Booking and financial flow

~~~mermaid
stateDiagram-v2
 [*] --> REQUESTED
 REQUESTED --> ACCEPTED
 ACCEPTED --> ON_THE_WAY
 ON_THE_WAY --> ARRIVED
 ARRIVED --> ESTIMATE_PENDING
 ESTIMATE_PENDING --> ESTIMATE_APPROVED
 ESTIMATE_APPROVED --> SERVICE_IN_PROGRESS
 SERVICE_IN_PROGRESS --> COMPLETED
 REQUESTED --> CANCELLED
 ACCEPTED --> CANCELLED
 ON_THE_WAY --> CANCELLED
 ARRIVED --> CANCELLED
 ESTIMATE_PENDING --> CANCELLED
 ESTIMATE_APPROVED --> CANCELLED
~~~

Transitions use server validation, expected status/round checks and locking paths. Payment completion updates payment, earnings and booking together in the existing service. Razorpay webhook reconciliation, capture verification and durable provider-event storage are not implemented.

### Notifications, chat and location

~~~mermaid
flowchart TD
 E[Validated event] --> N[(notifications)]
 N --> Q[HTTP polling]
 N --> R[Optional Socket.IO relay]
 Q --> B[NotificationBell]
 R --> B
 C[Customer] --> M[/booking messages API/]
 K[Assigned mechanic] --> M
 M --> MD[(booking_messages)]
 C --> G[/booking location API/]
 K --> G
 G --> GD[(booking_locations)]
~~~

Persistent chat and last-known location APIs have participant checks. Booking-room sockets, Socket.IO GPS transport, reconnect/revocation testing and routing ETA remain incomplete.

## Target production architecture

Retain the modular monolith and add verified provider adapters, durable payment-event reconciliation, itemized estimates/invoices, managed PostgreSQL backups, private object storage, monitored Socket.IO, email/SMS/push delivery, routing, rate limits, observability, restore drills and deployment smoke tests.

~~~mermaid
flowchart LR
 Apps[Responsive web and future mobile] --> Edge[HTTPS Next.js]
 Edge --> Mods[Auth / marketplace / booking / payment / admin]
 Mods --> DB[(Managed PostgreSQL + backups)]
 Mods --> Jobs[Durable jobs/events]
 Mods --> Sock[Persistent Socket.IO]
 Mods --> Store[Private object storage]
 Mods --> Providers[Mail / push / maps / payment]
 Edge --> Obs[Logs, metrics, alerts]
~~~

Implemented, partial, planned and unverified capabilities are maintained in PROJECT_PROGRESS.md; architecture claims must follow source and evidence.
