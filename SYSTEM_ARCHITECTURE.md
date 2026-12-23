# MECHNOW System Architecture

## Runtime SEO and public navigation ? 2026-12-23 ? Used-Agent: Codex

Server metadata, structured data, robots and sitemap resolve the same runtime origin. The home page waits for catalogue reads before sending the hero. React request caching shares reads without retaining availability across requests. The city query joins approved online profiles to active categories, filters out QA IDs and returns distinct city and service pairs. It supports explicit offers and legacy profile fields. Only supplied, reviewed cities appear in the hub, links and sitemap.

## Discovery origin · 2026-12-23 · Used-Agent: Codex

HeroSearch and Directory share Locate. Search addresses or Enter explicitly requests Nominatim results. Selection sends location=lat,lng with source=manual and the encoded public label. GPS retains three decimal places without the reverse address in the URL. Plain area searches still use area text. Clear filters resets the full search. Clear location removes only the origin on the next submit.

Discovery validates the query before reading the directory. The existing server-side Haversine calculation uses kilometres, approved online providers, their coverage radii and the requested range. The public projection rounds provider coordinates. DEBUG_DISCOVERY=true in development logs coarse positions and counts without addresses or account IDs.

## Search visibility · 2026-12-23 · Used-Agent: Codex

Root robots metadata defaults to noindex. Public pages opt in through src/lib/seo.ts. The sitemap and public HTML share catalogue and city eligibility in src/server/seo.ts. Request-scoped category caching avoids duplicate reads. See docs/SEO_STRATEGY.md for release settings and exclusions.

## Test-only account fixtures · 2026-12-22 · Used-Agent: Codex

Run locally from the repository root only against the owner-confirmed isolated Neon QA endpoint. The seed script checks a host/database fingerprint, requires explicit target confirmation and refuses production. Never reuse this database for production. The fingerprint identifies the target and cannot guarantee continuing isolation if deployment settings change.

Supply the agreed fixture password privately. In Windows PowerShell use:

```powershell
$value = Read-Host 'Shared QA password' -AsSecureString
try {
  $env:MECHNOW_SEED_PASSWORD = [System.Net.NetworkCredential]::new('', $value).Password
  npm run db:seed:test-users -- --confirm-test=0ef34f7d6b7c
} finally {
  Remove-Item Env:MECHNOW_SEED_PASSWORD -ErrorAction SilentlyContinue
  $value.Dispose()
}
```

Use the same password on repeat runs. Better Auth hashes and verifies each credential. Drizzle inserts new verified test users and scoped synthetic approvals only. A conflicting non-fixture email aborts the batch. Existing accounts are never reset. The private reports in docs/TEST_ACCOUNTS.md and test-accounts.csv must stay outside source control, shared drives and deployment bundles. No live providers or inboxes are needed. Test mobile numbers and document placeholders must never be used for real outreach or verification.

## Error boundaries · 2026-12-19 · Used-Agent: Codex

All application API handlers use src/server/errors.ts. Next request instrumentation correlates server failures with safe render digests. Trusted session lookup determines return navigation. Booking notifications use nested savepoints. The relay requires acknowledged room joins and disconnects on failed session verification. The inference service shares request UUIDs with Next. See [error handling](docs/ERROR_HANDLING.md) for wire format, retry limits, payment checks and recovery tests.

## Current MVP architecture

### Booking and chat translation

Runtime diagnostics · 2026-12-19 · Used-Agent: Codex

Each checkpoint loads independently. A partial load returns HTTP 503 with status degraded, model_loaded false and model_errors keyed by direction. Loaded directions still accept translations. Check both repositories with the same Hugging Face account when HTTP_403 appears. Restart Uvicorn after granting access. For production readiness require both checkpoints. The server records request and message IDs, source and target, version, duration, status and error category without chat bodies. Failed requests can be retried explicitly after three seconds or on another read after a minute.

Chat reads include the authenticated viewer's preference. When it changes, visible incoming messages request their new representation. Reopen a booking to refresh its problem description. Language-specific vocabulary helps distinguish Hindi and Marathi before using a sender hint. A limited set of Romanized Hindi constructions triggers Hindi normalization for inference. Other Latin-script text defaults to English. Mixed-language recognition remains approximate.

2026-12-19 · Used-Agent: Codex

Next.js remains responsible for Better Auth, booking permissions, Drizzle and Socket.IO. Booking and message writes save originals and a sender language hint. Next.js schedules best-effort translation after responding. The relay checks Better Auth's signed session cookie and PostgreSQL session. Each message event wakes the existing authenticated cursor reader, which supplies ordering and sender identity. Polling covers reconnects. No translation is broadcast to a shared room.

Visible recipient text calls POST /api/bookings/[id]/translation with an optional numeric message ID and retry boolean. The server verifies assignment, approved mechanic state and recipient identity, then derives the target from PostgreSQL. No browser text, provider key or target is accepted. A database claim prevents concurrent inference. The service has a 15-second client deadline and stale claims can be reclaimed after 25 seconds. Explicit failed retries have a three-second cooldown. Originals remain accessible. This is best-effort with read recovery, without a durable queue.

The private FastAPI CPU worker loads the two [English to Indic](https://huggingface.co/ai4bharat/indictrans2-en-indic-dist-200M) and [Indic to English](https://huggingface.co/ai4bharat/indictrans2-indic-en-dist-200M) AI4Bharat IndicTrans2 distilled checkpoints at startup. Model cards identify MIT terms. Preserve license and attribution on redistribution and review dependency terms individually. Accept both access gates. Weight metadata totals 2,011,781,264 bytes before caches and runtime overhead. The newer [Indic-Translate](https://huggingface.co/bodhan-ai/indic-translate) uses Gemma 4 E4B with separate terms. The smaller pair was selected for CPU trials. English connects directly to Hindi, Marathi, Kannada and Tamil. Other pairs pivot through English and can compound errors.

Language labels live in translation-service/languages.json. Script detection uses a sender preference hint for shared Devanagari, defaulting to Hindi. Mixed scripts, romanized languages and ambiguous Hindi/Marathi may be misidentified. Protected patterns are separated from model input and restored exactly. This can reduce fluency. Text including personal information still reaches the private worker. Use HTTPS, restrict ingress and disable request-body logging. Keep original emergency instructions available for confirmation. Do not rely solely on inferred meaning.

#### Windows development

Install uv if needed with `winget install astral-sh.uv`. In a new PowerShell terminal from the repository root run

```powershell
npm run db:migrate
Set-Location translation-service
if (!(Test-Path .env)) { Copy-Item .env.example .env }
notepad .env
```

Set HF_TOKEN to a read token with access to both gated models. Set TRANSLATION_SERVICE_API_KEY to a private random value shared with Next.js. A password manager can generate it. Never use NEXT_PUBLIC for either secret. The default version is it2-200m-v1. Run

```powershell
.\setup.ps1
```

Setup provisions Python 3.11 in .venv, installs CPU dependencies, runs tests and starts one Uvicorn worker. First startup downloads the pinned model revisions. Later startups use the Hugging Face cache. In another PowerShell window from the root run

```powershell
Invoke-RestMethod http://127.0.0.1:8000/health
Set-Location translation-service
$env:BENCHMARK_WORKER_PID = (Get-NetTCPConnection -LocalPort 8000 -State Listen | Select-Object -First 1).OwningProcess
.venv\Scripts\python.exe -X utf8 benchmark.py
```

Health returns 503 until both models load. The benchmark exercises all 20 directions, prints synthetic outputs and latency, and samples the worker's RSS. Require human language review. A nonempty result alone does not establish accuracy. For 401/403 check both model grants and token scope, then restart. Check outbound HTTPS, disk space and HF_HOME for download errors. If Windows blocks activation, invoke the virtual environment executable directly. For dependency conflicts recreate a dedicated Python 3.11 environment using requirements-dev.txt. Use the CPU PyTorch index. No MSVC toolkit compilation is required. Reduce CPU_THREADS or batch size on constrained machines, keep one worker, and avoid multi-worker replicas until memory has been measured.

Set these server-only values in the root .env.local once health is green

```dotenv
TRANSLATION_ENABLED=true
TRANSLATION_SERVICE_URL=http://127.0.0.1:8000
TRANSLATION_SERVICE_API_KEY=<same private key>
TRANSLATION_MODEL_VERSION=it2-200m-v1
```

Run `npm run dev` and `npm run realtime` in separate root terminals. Choose a language in each profile. Use a new booking and reply from the assigned mechanic. Test View original and Retry. Set TRANSLATION_ENABLED=false to disable inference and restart the app. Language choices remain stored.

GET /health returns readiness, device, languages, version and process RSS. POST /translate requires X-API-Key and JSON such as `{"text":"Car stopped","source_language":"eng_Latn","target_language":"hin_Deva"}`. POST /translate/batch replaces text with texts, an array of one to eight strings for the same pair. Each text is limited to 1,000 characters. Success contains original_text, translated_text, source_language, target_language, model and status. Batch responses wrap these in results. The service rejects unauthorized, oversized or invalid requests (401, 413, 422), applies a per-worker budget of 120 requests per minute (429), serializes inference and reports model failure (503).

#### Hosting

Before any deployment, benchmark cold start, large batches and memory under load. Docker builds from translation-service, excludes weights and starts Uvicorn on PORT. The Render blueprint at translation-service/render.yaml uses a paid plan placeholder and manual updates. Validate its plan against peak memory plus headroom and approve costs before creating resources. Free plans may sleep or exceed RAM, CPU or startup limits. Configure HF_TOKEN and the shared key privately, mount a writable HF_HOME if available, and verify /health. Model overrides EN_INDIC_MODEL, EN_INDIC_REVISION, INDIC_EN_MODEL and INDIC_EN_REVISION must point to compatible reviewed code and immutable revisions because the tokenizer and model execute repository code. Bump TRANSLATION_MODEL_VERSION on both services when changing inference.

For Vercel, migrate the target database once after backup, set the four server variables above with the actual HTTPS service origin and redeploy. Keep the existing Socket.IO host. Do not include HF_TOKEN on Vercel. Allow sufficient post-response execution time. If inference fails, retry from the portal. No live deployment has been approved.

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
