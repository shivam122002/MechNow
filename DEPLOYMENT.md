# MECHNOW production deployment manual

Reviewed 19 December 2026 · source snapshot `57f69bb` on `main` · Used-Agent: Codex

**Decision — use a restricted staging environment first. Full production launch is BLOCKED.** This guide covers one GitHub repository, three deployable processes and a managed database. No service was purchased, deployed or upgraded during the review. All example domains under `example.com` are fictitious. Replace angle-bracket placeholders in your secret manager. Never paste real values into this file.

[1. Release gates](#1-release-gates) · [2. Architecture](#2-architecture) · [3. Preparation](#3-preparation) · [4. PostgreSQL](#4-postgresql) · [5. Translation](#5-translation) · [6. Realtime](#6-realtime) · [7. Vercel](#7-vercel) · [8. Domain and providers](#8-domain-and-providers) · [9. Environment inventory](#9-environment-inventory) · [10. Acceptance](#10-acceptance) · [11. Cost](#11-cost) · [12. Troubleshooting](#12-troubleshooting) · [13. Recovery](#13-recovery)

## 1. Release gates

| Component | Decision | Evidence and condition to proceed |
|---|---|---|
| Web app | READY AFTER CONFIGURATION for protected staging | Next production build verified locally. Hosted functions, mail, permissions, payload sizes and external callbacks remain unverified. |
| Database | READY AFTER CONFIGURATION | Local PostgreSQL 19 migration replay previously verified. Managed target, role grants, TLS, backups and restore drill required. |
| Translation | BLOCKED for all languages | [BLOCKER – NOT READY FOR PRODUCTION] Reverse checkpoint HTTP 403. Degraded health fails Render HTTP checks. Keep translation off until §5 passes. |
| Socket.IO | BLOCKED across the proposed domains | [BLOCKER – NOT READY FOR PRODUCTION] Browser cannot send the app's host-only session cookie to an unrelated host. Listener, session revocation, backlog and shutdown need production work. See §6. |
| Payments | BLOCKED for money movement | [BLOCKER – NOT READY FOR PRODUCTION] Order persistence, webhook and reconciliation gaps. Confirm capture checks in sandbox. Mock mode can mark payments successful. There is no payment-off switch. |
| Verification files | NOT VERIFIED at scale | Current storage is database JSON. Cloudinary has no runtime integration. Prove access control, response sizes, scanning and retention before accepting real documents. |
| Secrets | BLOCKED until rotated | [BLOCKER – NOT READY FOR PRODUCTION] Local credentials were visible in shared development context. Complete §3 first. |

**Exact execution order.** Follow these steps for staging, then repeat with separate production resources. Record the release SHA, successful checks, service origins and owners in a private release record. Stop at a failed mandatory gate. Optional services can stay disabled in a protected demo.

1. Review the branch and lockfile, rotate exposed credentials, isolate staging, run local checks (§3).
2. Choose canonical hostnames and a region. Reserve a controlled app origin for mail, CORS and Turnstile. Decide whether to defer realtime.
3. Create the managed database and roles. Save direct and pooled URLs separately. Rehearse backup and restore, then apply reviewed migrations once (§4).
4. Obtain both model grants, run the local benchmark, and budget for the worker. Only after passing, deploy FastAPI and record its HTTPS URL and green health (§5).
5. Resolve relay authentication and hardening. Deploy and test transport before configuring a browser socket URL (§6). Otherwise omit it and test polling.
6. Import the root app into Vercel. Set scoped variables, test keys, canonical URL and mail delivery. Protect access before the first build. Deploy with dependent features off if necessary (§7).
7. Attach DNS, wait for HTTPS, update all origins. Check uploads against actual database storage. Configure mail, optional CAPTCHA and OTP, maps and Razorpay Test Mode (§8). Defer webhooks until a verified receiver exists.
8. Redeploy affected services. Provision the first admin under change control. Test both roles together, then admin, failures and restore (§10). Review costs (§11).
9. Obtain owner approval. Promote only a tested, correctly scoped build. Keep traffic restricted if any mandatory gate remains unresolved. Monitor and roll back using §§12–13.

## 2. Architecture

```mermaid
flowchart LR
  G[GitHub MechNow main] --> V[Vercel Next.js]
  G --> R[Render Node relay]
  G --> T[Render FastAPI CPU worker]
  B[Browser] -->|HTTPS| V
  B -. approved socket transport .-> R
  V -->|pg and Drizzle| D[(Managed PostgreSQL)]
  R -->|pg polling| D
  V -->|HTTPS X-API-Key| T
  T -->|startup download| H[Hugging Face gated models]
  V --> E[Mail, maps, OTP, checkout]
```

| Deployment | Root relative to repository | Build / start | Owns |
|---|---|---|---|
| Vercel | `.` (leave root at repository root) | npm lockfile install, `npm run build`, managed Next runtime | Pages, route handlers, authorization, Drizzle, provider calls |
| Render translation | `translation-service` | Dockerfile and its CMD | Stateless HTTP inference with in-memory weights, no DB |
| Render realtime | `.` (blank root in Render) | `npm ci`, `npm run realtime` | Long-lived HTTP server, Socket.IO rooms, database polling |
| Migration job | root on trusted operator machine or protected CI | `npm ci`, then `npm run db:migrate` once | DDL with direct connection, independent of web builds |

All three dashboards connect to the same repo and branch. No repository split or second frontend. Changes to `translation-service/languages.json` also affect the Next build via `src/lib/languages.ts`. Do not exclude that directory wholesale. Coordinate releases by commit. The existing Render Blueprint covers only translation.

### Versions and source map

The npm lockfile resolves Next.js 16.5.1 App Router, React and React DOM 19.3.1, TypeScript 5.9.3, Tailwind 4.3.3, Drizzle ORM 0.45.4, Drizzle Kit 0.31.11, pg 8.23.1, Better Auth 1.7.30, Zod 4.6.7, Socket.IO server/client 4.8.4, MapLibre GL 6.22.0 and Nodemailer 10.6.7. Development uses ESLint 9.39.5, Vitest 5.1.2, jsdom 29.1.1 and @playwright/test 1.66.0. Use Node 24.x on both hosts (local 24.14.0, npm 11.9.0). Next requires at least 20.9.0, but Vitest requires 22.12+, 24.x or 26+. No root engine pin. Do not install only production packages before compiling.

- `src/app` provides the homepage, `/find-mechanic`, `/mechanics/[id]`, auth pages, `/dashboard`, onboarding, role sections and customer/mechanic booking details. `src/server/access.ts`, `profile.ts` and Better Auth validate users. `src/app/api/auth/[...all]/route.ts` exports GET and POST. No separate OAuth provider setup was identified.
- `src/app/api` also contains `admin`, `customer`, `mechanic`, `profile`, `payment`, `geocoding`, `notifications`, `health`, `presence/logout`, `presence/logout/check`, `bookings/accept` and `bookings/[id]/{messages,translation,location,route}`. These use Node facilities including pg, crypto, Buffer and SMTP. Keep the Node runtime. `next.config.ts` disables the powered-by header. There is no static export or custom server build.
- `src/server/booking.ts`, `work.ts`, `customer.ts`, `payments.ts` and `messages.ts` handle workflow, ownership and financial decisions. `src/components/BookingChat.tsx`, `LiveTracking.tsx` and `NotificationBell.tsx` use HTTP with optional relay events. `scripts/realtime-server.mjs` is a separate server. A Vercel build does not start it.
- Translation uses Next `after` plus recipient reads. It is bounded by function lifetime and has no durable queue. A missed warm-up can recover on read. Account mail, order creation and geocoding have external dependencies. No scheduled payment recovery, durable job runner, FCM deployment or Cloudinary adapter was found. In-process limits and timers are per instance.
- [ACTION REQUIRED – VERIFY BEFORE DEPLOYMENT] Hosted concurrency, pool exhaustion, cold starts, function duration, transaction timeouts, SMTP connectivity and large aggregate admin responses need measurements. Vercel documents a [4.5 MB function request or response limit](https://vercel.com/docs/functions/limitations). Test collections of base64 documents, even if individual uploads pass. Keep credentials and database code out of client imports. Audit built browser assets before promotion.

## 3. Preparation

### Isolate accounts and rotate secrets

1. Enable MFA on GitHub, Vercel, Render, database, email and payment accounts. Restrict repository installations to `shivam122002/MechNow`. Protect `main` with reviews and use separate staging resources. Do not let untrusted preview branches run against real customer data.
2. Treat the shared database password, Better Auth secret, Gmail app password, Cloudinary API credentials, Razorpay Test key pair and translation service key as compromised. Create replacements, update authorized consumers and revoke old access. Revoke exposed mail and third-party keys promptly. Generate separate production values even for unexposed credentials. Review provider activity and DB access. Reissue the HF token and webhook secret if exposed, scope them separately. Changing the auth signing secret requires coordinated relay and web restarts and user sign-in again.
3. Generate a different value for each app secret with a password manager or run this Node command once per secret on a private Windows machine. It sends 32 random bytes encoded as hex to the clipboard. Paste directly into the secret store, clear the clipboard and avoid synchronized clipboard history.

   ```powershell
   node -e "process.stdout.write(require('node:crypto').randomBytes(32).toString('hex'))" | Set-Clipboard
   ```

4. Keep root `.env.local` and `translation-service/.env` local. Only sanitized `.env.example` files belong in Git. Do not upload local files to hosting dashboards. Avoid screenshots, shell history, chat, debug dumps and credentials in URLs shown in tickets. Treat reset links as credentials. Development mail without a provider skips delivery and does not print account links. Inspect platform URL/query logs for tokens, GPS, headers and PII. Restrict access, redact and shorten retention.
5. The checkout ignores both actual env files, venv and model files. A bounded scan of local Git text history found no exact full values from the selected current private settings. PostgreSQL URL patterns occurred in the example and historical `drizzle.config.ts`. [ACTION REQUIRED – VERIFY BEFORE DEPLOYMENT] Review those revisions privately. A match may be a placeholder. No blanket assurance about historic secrets, binaries, forks, logs or client bundles is possible. Run an approved redacting secret scanner across all fetched refs, CI logs and build output. If confirmed, revoke first, audit use and coordinate any history cleanup separately. Never auto-rewrite history.

### Reproducible local preflight

Use PowerShell from the repo root in a fresh development checkout. `npm ci` replaces installed dependencies. Stop running dev processes first. These checks do not require a production connection.

```powershell
git status -sb
git rev-parse HEAD
git check-ignore .env.local translation-service/.env
git ls-files -- .env.local translation-service/.env '*.safetensors' '*.bin' '*.pem'
git log --all --oneline -- .env.local translation-service/.env .env.example drizzle.config.ts
node -v
npm -v
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

Expect two ignored paths and no tracked secrets or weights. Stop on any failed command. Review skipped tests. `npm run test:e2e` invokes Playwright, but automated project coverage and browser setup must be checked. Test scripts can write fixtures. Only enable DB suites on disposable databases. Never run them on hosted production. `npm run dev` starts the local UI. For production-like testing run `npm start` after the build instead. Use separate terminals for `npm run realtime` and §5. Use one hostname throughout for cookies. Generated `.next`, `node_modules`, test artifacts, `competition` and documentation are not deployment roots.

## 4. PostgreSQL

The development connection is local. No managed provider is selected in code. `src/db/index.ts` shares a Drizzle node-postgres pool per process (8-second connection timeout, maximum 10). Each warm Vercel instance can open its own pool. The relay creates a separate pg pool. Translation never connects. Local PostgreSQL 19 is the tested baseline. [ACTION REQUIRED – VERIFY BEFORE DEPLOYMENT] Exact minimum and managed major compatibility are unverified. Choose a supported stable major and replay on that exact version. Do not restore a newer server's dump onto an older version without a tested compatibility plan.

### Choose and provision

For a first managed rehearsal use [Neon](https://neon.com/docs/connect/connect-from-any-app) for separate pooled and direct endpoints. Its compute can stay awake under the relay's two-second polls. [Supabase](https://supabase.com/docs/guides/database/connecting-to-postgres) works as PostgreSQL without replacing Better Auth. Prefer a connection pooler for serverless use. Verify IPv6 support on direct endpoints or use a documented compatible session endpoint from an IPv4 client. Ensure Supabase Data API access to public tables is disabled or explicitly secured before creating app tables. An always-on managed PostgreSQL instance near both runtimes is another option for sustained polling. Compare §11.

1. Sign up at [Neon Console](https://console.neon.tech/) via GitHub or email. Select **New project**, name it `mechnow-staging`, choose the desired major and a region close to application functions and users. Create a dedicated database/role if the defaults are shared. Create a different project for production. In Supabase use **New project**, choose organization, region and strong password, then **Connect**.
2. Enable backups and verify restore retention and project limits. Review allowed networks and serverless egress support. Do not disable TLS verification or indiscriminately open firewall rules. Use unique roles for migrations, runtime and relay. The operator needs DDL in the app and Drizzle bookkeeping schemas. The web role needs DML on app tables and sequences. The relay reads sessions, users, bookings, notifications, messages and locations and updates mechanic availability. Restrict other grants.
3. In **Connect** choose database, branch and role. Copy the direct URI for migrations/backup into a secret store. Select pooling and copy the app URI for Vercel. Prefer a direct or session endpoint for the persistent relay if its connection budget permits. Use the provider's TLS and CA instructions on each. Supply each service its own `DATABASE_URL` for the same logical database.
4. When composing a URI, percent-encode username and password separately once. For example `@` becomes `%40`, `#` becomes `%23`, `/` becomes `%2F` and `%` becomes `%25`. Keep delimiters intact. Prefer provided URI strings. Confirm pg's CA and hostname validation with your provider. Never set TLS verification off to silence an error.
5. Inspect provider connections and `SHOW max_connections;`. Compare peak web instances × 10 plus relay, migration and administration connections with available slots and pooler limits. Test transactions, row locks and transaction advisory locks. A pooler is not an unlimited database. Check pooler compatibility with pg and Drizzle before use.

### Back up and test restore

Install [PostgreSQL client tools](https://www.postgresql.org/docs/current/app-pgdump.html) matching the server major or a compatible newer dump client. Use a provider snapshot with point-in-time recovery where available. Record database, commit, timestamp and restore target. For a dedicated database use libpq service entries `mech_source` and `mech_restore_lab` configured privately in `%APPDATA%\postgresql\.pg_service.conf` on Windows, with separate host, port, dbname, user, sslmode and CA settings. Use the password prompt or protected passfile. The lab must be a new empty database. Run from a private encrypted backup directory outside Git.

```powershell
psql "service=mech_source" -X -c "SELECT current_database(), current_user, version();"
psql "service=mech_restore_lab" -X -c "SELECT current_database(), current_user, version();"
$archive = "mechnow-$(Get-Date -Format yyyyMMdd-HHmmss).dump"
pg_dump --dbname="service=mech_source" --format=custom --no-owner --no-acl --file=$archive
if ($LASTEXITCODE) { throw "Backup failed" }
pg_restore --list $archive | Select-Object -First 12
Get-FileHash $archive -Algorithm SHA256
```

Stop and confirm that the second endpoint is isolated, empty and writable. For providers with internal schemas prefer provider-native backups or a reviewed app-only export. Recreate roles and grants explicitly. Never restore untrusted archives.

```powershell
pg_restore --dbname="service=mech_restore_lab" --no-owner --no-acl --single-transaction --exit-on-error $archive
if ($LASTEXITCODE) { throw "Restore failed" }
```

Use [pg_restore](https://www.postgresql.org/docs/current/app-pgrestore.html) without destructive cleanup. Test counts, ownership, indexes, sign-in and workflows on the lab. The archive contains private records. Encrypt, restrict and expire backups and record a tested restore time.

### Apply migrations once

`drizzle.config.ts` loads the root Next environment, `src/db/schema.ts` re-exports `src/db/auth.ts`, and `drizzle/migrations/meta/_journal.json` orders 14 migrations from `0000_long_whirlwind.sql` through `0013_brown_madame_hydra.sql`. Review SQL, seed inserts, constraints, lock impact and journal before approval.

| Command | Use |
|---|---|
| `npm run db:generate` | Developer generates SQL and metadata from schema changes. Review and commit them before deployment. |
| `npm run db:migrate` | [Apply checked-in pending migrations](https://orm.drizzle.team/docs/drizzle-kit-migrate) to the chosen target under one operator. |
| `npm run db:push` | Direct schema synchronization. Avoid on production. It bypasses this reviewed deployment path. |
| `npx drizzle-kit studio` | Optional local database editor via installed Kit. Prefer a read-only lab role. Never expose publicly. |

In a clean checkout with `npm ci` completed, use an isolated PowerShell session for staging. Do not run migrations during web builds, previews or on every replica. The following prompt masks input. The URI still exists in process memory. Close the shell afterwards.

```powershell
$uri = Read-Host 'Direct staging database URI' -AsSecureString
$env:DATABASE_URL = [System.Net.NetworkCredential]::new('', $uri).Password
node -e "const c=new (require('pg').Client)({connectionString:process.env.DATABASE_URL});c.connect().then(()=>c.query('SELECT current_database(), current_user, version(), (SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()) AS tls')).then(r=>console.table(r.rows)).catch(e=>{console.error(e.code);process.exitCode=1}).finally(()=>c.end())"
```

Confirm target identity in the console as well as the query, TLS, backup and release SHA. Only after approval run this separate block. Repeat for production with a fresh protected session and an approved production URI at cutover.

```powershell
try {
  npm run db:migrate
  if ($LASTEXITCODE) { throw "Migration failed. Stop the release." }
} finally {
  Remove-Item Env:DATABASE_URL -ErrorAction SilentlyContinue
}
```

In the provider SQL editor check the journal and app data. Expect the reviewed migration count for a clean replay. Investigate differences before any rerun.

```sql
SELECT count(*) AS applied, max(created_at) AS latest FROM drizzle.__drizzle_migrations;
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY 1;
SELECT count(*) AS categories FROM service_categories WHERE active;
SELECT count(*) AS orphan_messages FROM booking_messages m
LEFT JOIN bookings b ON b.id=m.booking WHERE b.id IS NULL;
SELECT count(*) AS inconsistent_earnings FROM mechanic_earnings
WHERE gross <> platform_fee + net;
SELECT count(*) AS invalid_translations FROM content_translations
WHERE num_nonnulls(booking,message) <> 1;
```

- Compare journal timestamps with `meta/_journal.json` and inspect provider indexes and foreign keys. Expect service categories and zero invalid/orphan rows. The 19 app tables include `auth_user`, `auth_session`, `auth_account`, `auth_verification`, `profiles`, `verification_decisions`, `vehicles`, `service_categories`, `bookings`, `reviews`, `admin_audit`, `complaints`, `restrictions`, `booking_messages`, `booking_locations`, `payments`, `mechanic_earnings`, `notifications` and `content_translations`.
- User/profile IDs own vehicles and jobs. Unique booking keys constrain payments, earnings and reviews. Message retry uniqueness covers booking, sender and client ID. Participant location and notification event indexes enforce separate constraints. Translation rows reference exactly one message or booking, unique per target/version. Validate status enums, timestamps, sequences, cascading actions and invoice uniqueness after restore.
- Prefer an empty migrated database. Never copy development fixtures, sessions, OTPs, verification tokens, private files or simulated payment history into production by default. For an approved import, stop writes, export an approved subset to a lab, remove or mask sensitive fields there, preserve parent IDs, import parents before children, reset sequences under DBA supervision and reconcile totals by booking status, invoices and permissions. Do not mix a full schema restore with precreated tables. For full transfers restore into a **new** empty target including the matching journal, then apply only missing migrations. Verify restores without sending real email or payments. Retain the old target for rollback.

## 5. Translation

### Permission and sizing gate

`translation-service/app/main.py` creates `app.main:app`. `app/engine.py` loads both model/tokenizer pairs once per worker during startup. `app/processing.py` handles script conversion. `languages.json` is shared with TypeScript. `it2-200m-v1` is an internal response/cache version. It maps operationally to the following pinned defaults, independently selected in the engine.

| Direction | Hugging Face repository | Pinned revision | Access on review date |
|---|---|---|---|
| English → Indic | [ai4bharat/indictrans2-en-indic-dist-200M](https://huggingface.co/ai4bharat/indictrans2-en-indic-dist-200M) | `2cfd0a20057756d756bf3e53528f492afc52f91a` | Gated, authorized worker loaded |
| Indic → English | [ai4bharat/indictrans2-indic-en-dist-200M](https://huggingface.co/ai4bharat/indictrans2-indic-en-dist-200M) | `d66a2122ad6d28184f3dc3797b652bd80ae3f65f` | Gated, HTTP 403 on this account |

1. Create and verify a [Hugging Face](https://huggingface.co/join) account. Open **each** repository individually. Review MIT attribution and access terms, request access and wait for approval. A grant on one does not unlock the other. See [gated models](https://huggingface.co/docs/hub/models-gated).
2. Under [Settings → Access Tokens](https://huggingface.co/settings/tokens), create a dedicated read token authorized for both repositories. Both need account access and authenticated first downloads. Use `HF_TOKEN` in the translation environment only. Keep production and local tokens separate. If overriding repositories, also set the corresponding immutable revisions. Review executable remote code before trusting it. Only safetensors weights are requested.
3. Local installed Python 3.11.17, FastAPI 0.168.3, Uvicorn 0.58.0, Pydantic 2.14.4, torch 2.16.0+cpu, Transformers 4.51.3, sentencepiece 0.2.3, sacremoses 0.2.0, indic-nlp-library 0.92, protobuf 7.37.1, python-dotenv 1.2.4, psutil 7.2.2, pytest 9.2.0 and httpx 0.29.0 were observed locally. `requirements.txt` uses ranges except Transformers. `requirements-dev.txt` adds tests. [ACTION REQUIRED – VERIFY BEFORE DEPLOYMENT] Linux resolutions may differ. Validate and lock a known-good image before promotion.
4. Install uv via `winget install astral-sh.uv` if missing. From the repository root use the following on Windows. Setup can install Python 3.11, create a venv, install CPU dependencies, test and run the server. Edit only the ignored local file. Put the translation key, token and model version there.

   ```powershell
   Set-Location translation-service
   if (!(Test-Path .env)) { Copy-Item .env.example .env }
   notepad .env
   .\setup.ps1
   ```

5. For subsequent starts, from `translation-service` run `.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 1`. In another PowerShell terminal from the root run the following **after both models load**. A non-200 health response should stop the benchmark.

```powershell
Set-Location translation-service
Invoke-RestMethod http://127.0.0.1:8000/health
$env:BENCHMARK_WORKER_PID = (Get-NetTCPConnection -LocalPort 8000 -State Listen | Select-Object -First 1).OwningProcess
.\.venv\Scripts\python.exe -X utf8 benchmark.py
.\.venv\Scripts\python.exe -m pytest -q
```

6. English `eng_Latn` to Hindi `hin_Deva`, Marathi `mar_Deva`, Kannada `kan_Knda` and Tamil `tam_Taml` returned target text in local CPU probes using a synthetic phrase. This confirms inference, not accuracy. The four reverse and 12 other Indic-to-Indic directions are blocked because the latter pivot through English. Same-language content remains original. Devanagari relies on vocabulary and a speaker hint. Only recognized Romanized Hindi constructions are normalized. Verify mixed-language and emergency content with speakers. The benchmark exercises 20 directed pairs. Test Romanized Hindi separately.
7. Measured peak Windows process working set **1,177 MiB** during the single-direction engine probe. Forward cache **1,055 MiB**, reverse cache empty. Both safetensors files together total about 2.01 GB from weight metadata. Allow extra capacity for dependencies, tokenizer files, revisions, temporary downloads and activations. Full Linux peak, disk, latency and throughput are **UNVERIFIED**. Start with one CPU worker. As a sizing experiment only, evaluate an 8 GB RAM class with at least 6 GB writable cache after approvals. Reassess from peak memory during cold load plus full batches and repeated requests. Do not choose a plan from parameter count alone.

### Render setup after both grants

1. Sign in at [Render](https://dashboard.render.com/) with GitHub, create or select a workspace, authorize the GitHub App for the existing repo. Choose **New → Web Service → Git Provider**, connect `shivam122002/MechNow`. Choose a unique name such as `mechnow-translation-staging`, region near Vercel, branch `main`, root `translation-service`.
2. Choose **Docker**. Set Dockerfile path `./Dockerfile` and build context `.` relative to this service root. Leave build/start overrides empty. Docker automatically builds the image. The existing file uses `python:3.11-slim`, libgomp1, CPU PyTorch, installs requirements, copies `app` and `languages.json`, runs as `inference` and starts `python -m uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1` through a shell. The ignore list excludes env, venv and weights. [ACTION REQUIRED – VERIFY BEFORE DEPLOYMENT] Build locally with Docker running using `docker build -t mechnow-translation:check ./translation-service`. Validate startup in a private environment. Docker runtime was not verified.
3. A native Python service is possible with Python 3.11, suitable OS libraries and the same root. Build with `pip install --index-url https://download.pytorch.org/whl/cpu "torch>=2.6,<3" && pip install -r requirements.txt` and start with `python -m uvicorn app.main:app --host 0.0.0.0 --port "$PORT" --workers 1` in Render's Linux shell. Docker is preferred for reproducible CPU wheels, Linux dependencies, user and mount location. Do not use the PowerShell setup script on Render.
4. Choose an approved paid instance only after sizing. Under Environment add the T entries from §9. Set private `HF_TOKEN`, private `TRANSLATION_SERVICE_API_KEY`, version and CPU threads. No database or Better Auth secret. Leave automatic deployments off initially. Under Advanced set health path `/health`. The existing `translation-service/render.yaml` is an alternative [Blueprint](https://render.com/docs/blueprint-spec), with `plan: pro` and manual updates. Verify the current plan identifier, resources and price before using it. Do not create the same service twice.
5. Weights download at startup. Default container storage is ephemeral. Without persistence a new instance can redownload both checkpoints. A disk is optional for correctness, recommended for repeat cold starts. If approved, add a [persistent disk](https://render.com/docs/disks) mounted at `/service/models` and verify the unprivileged user can write after mounting. A disk attaches to one instance and affects scaling and zero-downtime deploys. Keep secrets in Environment. Recheck cache permissions and health after a restart.
6. Click **Create Web Service** only after budget approval. Watch Events and Logs. Record the generated HTTPS origin, without `/translate`. GET `/health` must return 200, `healthy`, `model_loaded=true`, correct device/version and both directions. A partial load returns 503 `degraded` with `model_errors`. Render [health checks](https://render.com/docs/health-checks) can restart that worker or fail deployment. Do not mask it with an always-green endpoint. If the first load cannot fit the deploy window, use controlled persistent prewarming or a separately managed CPU VM and repeat inference checks.
7. From a trusted local shell in `translation-service`, set the origin below to the actual URL and supply the private key via a masked prompt. Use only synthetic text. Test unauthorized requests separately and expect 401.

```powershell
$service = 'https://translate.example.com'
$key = Read-Host 'Worker API key' -AsSecureString
$headers = @{'X-API-Key'=[System.Net.NetworkCredential]::new('', $key).Password}
try {
  Invoke-RestMethod "$service/health"
  $body = @{text='Please come fast.';source_language='eng_Latn';target_language='hin_Deva'} | ConvertTo-Json
  Invoke-RestMethod "$service/translate" -Method Post -ContentType 'application/json' -Headers $headers -Body $body
} finally { $headers.Clear() }
```

8. Expect `status=success`, original and translated text, exact languages and matching model version. POST `/translate/batch` takes `texts` instead of `text`, 1–8 strings for one pair, and returns `results`. Each input is 1–1,000 trimmed characters. Middleware checks Content-Length up to 65,536 bytes and 120 authenticated requests per minute per worker. Invalid inputs give 422 or 413. A lock serializes inference with a three-second queue wait, 429 when busy. No browser CORS integration is intended. Require HTTPS, restrict ingress and add edge protection. Public health reveals model status and memory. Request validation alone cannot prevent overload.
9. Next calls the private-key-protected URL server-side with a 15-second deadline. Timed-out inference may continue consuming CPU. `src/server/translations.ts` caches completed results by subject, target and version, guards claims, supports explicit retry after three seconds and failed reads after a minute. Old processing claims expire after 25 seconds. No private text in diagnostic fields. Text is still sent to the worker. Approve regional processing, retention and access controls first. Enable the V variables only after §10 succeeds in staging.

## 6. Realtime

### Resolve the login boundary first

[BLOCKER – NOT READY FOR PRODUCTION] `scripts/realtime-server.mjs` expects a signed `better-auth.session_token` or `__Secure-better-auth.session_token` cookie. It checks the signature with the shared Better Auth secret and looks up the session, expiration and user in PostgreSQL. A browser can share cookies across localhost ports. It will not send a host-only app cookie to a different Render host, even with `withCredentials` and a successful CORS check. Sibling subdomains alone do not solve this.

Choose one of these paths before configuring the browser.

- **Protected rehearsal** — omit `NEXT_PUBLIC_SOCKET_IO_URL` completely. Verify HTTP polling for messages, notifications and tracking. Test presence separately. Polling does not provide the relay's disconnect cleanup.
- **Keep Vercel and Render** — implement and review short-lived, audience-bound socket tickets issued by the authenticated Next backend, with replay protection, strict origin checks and revocation. This needs code changes. Never copy a session cookie or signing key into client JavaScript.
- **Single public origin** — host Next and the relay as supervised processes on a persistent Node 24 host behind one TLS reverse proxy. Build at root, run `npm start` on 3000 and `npm run realtime` on 3100. Keep internal ports private. Route `/socket.io/` including its query string, polling GET/POST and Upgrade to the relay and everything else to Next. Preserve Host, Cookie, Origin and forwarded HTTPS headers. Use HTTP/1.1 upstream with Upgrade and Connection forwarding, disable buffering for socket traffic and set idle timeout above the heartbeat interval plus timeout. Set `BETTER_AUTH_URL` and `NEXT_PUBLIC_SOCKET_IO_URL` to the **same** HTTPS app origin before building. Test secure cookies and reconnects. This topology still needs the reliability work below. Do not assume a Vercel rewrite proxies persistent upgrades.

### Configure the second Render service

1. In the same Render workspace select **New → Web Service**. Connect the same GitHub repository. Name it `mechnow-realtime-staging`, branch `main`, same region as database where possible. Leave Root Directory empty. Select Node, choose [Node 24.x](https://render.com/docs/node-version) using the platform version settings and confirm the resolved major in logs. Use one always-on instance. Disable auto-deploy during rehearsal.
2. Build `npm ci`. Start `npm run realtime`. This launches the Node script directly. No Next build or static publish directory. Under Environment add the R settings from §9, including the relay database URI, identical signing secret and canonical app origin. CORS permits credentials for that origin. An origin includes scheme and port when nonstandard, with no path.
3. [Render web services](https://render.com/docs/web-services) require listening on all interfaces. The script uses `http.listen` without an explicit host (implicit wildcard), reads only `SOCKET_IO_PORT` and defaults to 3100. Set `SOCKET_IO_PORT=10000` to match Render's default `PORT`, or explicitly match the assigned value. Verify external reachability. Before launch support platform PORT and explicit `0.0.0.0` in code. Leave HTTP health path blank for TCP detection. No HTTP readiness endpoint exists here.
4. After approval create the service, inspect Logs for startup and database errors, and copy its generated HTTPS origin. Use a private terminal and replace the two example origins. This check prints no session identifier.

```powershell
$relay = 'https://events.example.com'
$result = Invoke-WebRequest -UseBasicParsing -Uri "$relay/socket.io/?EIO=4&transport=polling" -Headers @{Origin='https://app.example.com'}
$result.StatusCode
$result.Headers['Access-Control-Allow-Origin']
$result.Content.StartsWith('0{"sid"')
```

5. Expect 200, exact app origin and True. This is only the Engine.IO handshake. After §7, use DevTools → Network to check [WebSocket upgrade](https://render.com/docs/websocket) status 101, authenticated room events and reconnect. Verify unauthorized connections fail. Never export a HAR containing cookies. A successful TCP probe cannot verify session authorization.
6. The browser uses `NEXT_PUBLIC_SOCKET_IO_URL` at build time. `SOCKET_IO_URL` is parsed by Next but does not open a connection. Use HTTPS origins, no raw port on hosted TLS, no path. Rebuild Next after changes. The [Vercel WebSocket offering](https://vercel.com/changelog/websocket-support-is-now-in-public-beta) does not automatically run this standalone server.

### What to verify under load

- The relay joins user and role rooms. `booking:join` checks the booking participant before joining a booking room. Test leave, denied joins and reconnect on the same booking. Every two seconds the relay queries batches of up to 500 rows for `notification:new`, `booking:message` and `booking:location`. Chat clients can fetch recipient-specific content by HTTP cursor. Test status and estimate changes through the actual page refresh/API paths. There is no general booking-status event stream.
- Logout can be blocked for active work. Last-session mechanic logout clears online availability. Disconnect cleanup waits 30 seconds and uses local connections. Check `presence:changed`, last-device logout, multiple sessions, expiry and crash recovery. No durable cross-instance heartbeat. Do not scale out without shared membership, event coordination and appropriate polling affinity.
- [BLOCKER – NOT READY FOR PRODUCTION] Test and fix replay from initial cursors on restart, timestamp ties, revoked or completed booking membership, strict WebSocket origin enforcement, missed events and database failure. Session checks repeat around every ten seconds but failed session queries disconnect sockets and log a sanitized event. Require fail-closed authorization, sanitized error metrics, readiness and graceful shutdown with timer, socket and pool cleanup. Reconnection alone cannot prove no loss or replay.

## 7. Vercel

1. Sign up at [Vercel](https://vercel.com/signup) using GitHub. Select the appropriate team and commercial plan. In **Add New → Project → Import Git Repository** install or configure the GitHub integration for the existing repository only. Verify owner, name and latest reviewed SHA before **Import**. See [import instructions](https://vercel.com/docs/getting-started-with-vercel/import).
2. For rehearsal use a separate protected staging project with staging values, even for its Production environment. Enable deployment protection before sharing access. If the plan cannot restrict access, use a private lab. Prevent public registrations and real charges during testing.
3. Configure the following. Check **Settings → Environments → Production** for branch tracking and **Settings → Git** for repository linkage. Verify the commit in Deployments. [Git integration](https://vercel.com/docs/git) may trigger deployments automatically. Suspend automatic promotion until migrations and dependencies are ready.

| Field | Setting | Reason |
|---|---|---|
| Project name | `mechnow-staging` or a unique controlled name | Separate domains and secrets |
| Framework | Next.js | App Router plus Node route handlers |
| Root | `.` (repository root) | Contains package.json, lockfile, src, config and shared translation JSON |
| Node | 24.x in Build and Deployment settings | Match the tested major |
| Install | npm lockfile default or explicitly `npm ci` | Reproducible dependency graph including build tools |
| Build | `npm run build` | Existing Next build only |
| Output | Automatic Next.js default | No custom directory, start override or static export |
| Production branch | `main` for this checkout | Confirm the reviewed release SHA and branch protection |
| Functions | Node, region close to DB | Validate latency and duration before changing defaults |

4. Expand **Environment Variables** on import or go to **Project → Settings → Environment Variables**. Add each applicable V row in §9 individually, select scope, paste only its value without quotes and save. Treat private entries as sensitive. Production is the project's production branch, Preview is isolated branch builds, Development is local tooling. Do not give previews production credentials or use wildcard callback origins. Use stable test domains and matching auth values. See [scope and redeployment](https://vercel.com/docs/environment-variables).
5. Start with the pooled URL, new auth secret and reserved HTTPS app origin, an authorized mail provider, explicit sandbox payment choice, map configuration and optional features disabled. A hosted localhost URL points to a container or visitor's computer. Omit unused optional URLs entirely. Add the translation URL and key only after service verification. Set the public socket URL only with working authentication. Never add HF credentials to Vercel.
6. Click **Deploy**. Inspect Build Logs for install, type errors and route compilation. Confirm Ready, then use the protected deployment's URL to check the homepage and `/api/health`. Expect HTTP 200 and `{"status":"ready"}` from a service category query. A 503 needs database investigation. This probe does not check mail, data completeness, relay or AI. Auth tests require the canonical domain to resolve.
7. Complete §8. Save changed variables, open **Deployments → reviewed deployment → Redeploy**, confirm scope and commit. Public variables are compiled into browser code. Redeploy even for server-only changes. Verify the new deployment alias and repeat §10. Do not promote a preview containing sandbox public values.
8. **First administrator** — no public admin registration or confirmed bootstrap command. Register a controlled staff identity and verify its email. An authorized database operator must review the exact user ID, email verification, existing role and related profiles in `auth_user` and approve a single-account ADMIN promotion under change control. Require a backup, one affected row, fresh login and an audit record. Stop if the identity or schema is ambiguous. Never promote an arbitrary existing customer or mechanic.

## 8. Domain and providers

### DNS and authentication

1. Use an existing controlled domain or register one with a registrar after checking annual renewal and transfer terms. Enable MFA, renewal and DNS access controls. Pick one canonical name, for example `app.example.com`. Keep staging under another name.
2. In **Vercel → Project → Settings → Domains** add the exact hostname. Add root and www aliases only if needed, redirect them to the canonical name and avoid reciprocal redirects. Copy the displayed DNS requirements. At the authoritative DNS provider an A record maps an apex to an IP, a CNAME maps a subdomain to a hostname, and a TXT record can prove ownership. Use the values Vercel displays for this project. Preserve mail records. Follow [domain setup](https://vercel.com/docs/domains/working-with-domains/add-a-domain).
3. Run `Resolve-DnsName app.example.com` with your name. Wait for valid configuration, certificate issuance and HTTPS without browser warnings. Check the redirect chain and `/api/health`. If verification fails check nameservers, conflicting records, DNS proxy, CAA and propagation before changing app settings.
4. Set `BETTER_AUTH_URL=https://app.example.com` on web and relay. Use one strong secret per environment, shared only between these two services. Verify Set-Cookie scope, Secure, HttpOnly, SameSite, origin rejection, session persistence and logout without recording token values. Use a new verification email and password reset link. Check links point to the right domain and return through `/dashboard` or `/reset-password`. Test role guards against a second account.
5. For a domain change update both auth origins, relay CORS, browser socket origin, optional server URL, Turnstile hostnames, sender DNS, permitted map origins, payment site settings and any future webhook. If the worker moves also update `TRANSLATION_SERVICE_URL`. Verify Render custom domain TLS separately if used. Restart affected services and rebuild Next. Existing emailed links and cookies may still target the old host.

### Email and registration

- **Gmail SMTP** — enable 2-Step Verification on a dedicated Google account. In Security create an [App Password](https://support.google.com/accounts/answer/185833) named for this environment. If unavailable under organizational policy use an approved provider. Select `MECHNOW_EMAIL_PROVIDER=smtp`, host `smtp.gmail.com`, port 587 with STARTTLS or 465 with implicit TLS, mailbox as user and app password as password. Never use the normal account password. Set SMTP_FROM only to a permitted sender. Test hosted outbound connectivity and sender alignment. Check [Vercel mail guidance](https://vercel.com/kb/guide/sending-emails-from-an-application-on-vercel).
- **Resend alternative** — add a domain in Resend → Domains, publish the specified SPF and DKIM records and verify. Create a scoped sending key in API Keys, select `resend` and set the verified EMAIL_FROM. Keep the default API URL. Other provider strings fall through to the non-SMTP path. Development link logging is no evidence of delivery.
- Register fresh customer and mechanic accounts. Inspect inbox, spam and provider delivery logs. Verify each link once, check expired links fail, then request a password reset. Do not accept a successful HTTP response alone.
- **Turnstile** — create a Cloudflare account, open [Turnstile](https://developers.cloudflare.com/turnstile/get-started/), Add Widget, enter the exact production hostname, choose Managed and save. Copy public site key and matching private secret into their V rows. Set `NEXT_PUBLIC_CAPTCHA_REQUIRED=true` before building. Server validation uses the configured auth hostname. Check login, signup, reset request, reset and verification resend with valid, missing and replayed tokens. Use [testing keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) only locally. Leave the switch false and keys omitted if disabled.
- **Mobile OTP** — no vendor is bundled. Keep `OTP_REQUIRED=false` until an approved HTTPS service supports bearer-authenticated POST with JSON `{"action":"send","phone":"<phone>"}` returning `{"sent":true}` and `{"action":"verify","phone":"<phone>","code":"<code>"}` returning `{"verified":true}`. No redirects, eight-second timeout. Configure URL and token, enable, redeploy and test customer onboarding with valid, wrong, expired and reused codes, throttling and provider outage. Verify SMS costs, consent and rate limits.

### Uploads and maps

1. Verify customer photo and mechanic documents using synthetic files only. The profile handler stores data in `profiles.files` JSONB. Check the 2,200,000-byte request guard and 1,000,000-byte per-file limit, JPEG/PNG signatures and PDF only for eligible mechanic documents. Check admin access, denied unrelated accounts, large responses, backup growth, scanning and deletion obligations.
2. **Cloudinary is unused.** Setting keys moves no data. For a future integration create an account and production product environment, find Cloud Name and API Keys in Console, generate restricted credentials, inspect plan file-size and transformation quotas and store secrets server-side. Prefer [signed uploads](https://cloudinary.com/documentation/upload_images) with short-lived signatures, strict formats, sizes and private authenticated delivery. Unsigned presets can be abused. Require a reviewed adapter, access tests, migration reconciliation and retention plan before switching.
3. Configure a licensed HTTPS raster template and compatible embed endpoint. Test attribution, zoom, markers, address selection and permission denial on mobile. Follow [OSM tile policy](https://operations.osmfoundation.org/policies/tiles/) including attribution, caching and no bulk prefetch. Check attribution on every map including live tracking.
4. `/api/geocoding` handles India search and reverse geocoding. Provide a descriptive User-Agent with monitored contact. Five-result searches, a 24-hour memory cache and local throttling cannot guarantee the [public Nominatim policy](https://operations.osmfoundation.org/policies/nominatim/) across instances. One request per second is an aggregate maximum. No public autocomplete or confidential location submissions. Use a dedicated compliant provider or self-hosted instance for private addresses and scaled traffic, with shared rate controls and cache.
5. For road routes choose an approved OSRM-compatible origin. Verify `/route/v1/driving/` with longitude first and both participants in an eligible booking. Test timeout, missing point and direct-line fallback without invented ETA. Do not send private GPS to the [public demo](https://github.com/Project-OSRM/osrm-backend/wiki/Api-usage-policy). Require explicit provider privacy and capacity approval.

### Payments

[BLOCKER – NOT READY FOR PRODUCTION] Keep real users away from checkout until the following defects are resolved. `PAYMENT_PROVIDER=mock` simulates success and writes records. Use it only with isolated fixtures. Neither an empty string nor `prod` is a supported provider.

1. In Razorpay Dashboard switch to **Test Mode → Account & Settings → API Keys → Generate Key**. Save the test pair securely. Configure `PAYMENT_PROVIDER=razorpay`, `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in staging and redeploy. The ID goes to Checkout via the order response. The secret must remain on the server.
2. With an approved estimate and completed test job choose **Pay securely**. POST `/api/payment` takes an action and booking ID. The backend uses the server estimate × 100 in INR, minimum 100 paise, and Basic authentication for the Orders API. Check the response and Test dashboard. The receipt uses mn_ and the booking UUID (39 characters). Verify duplicate-order behavior in sandbox.
3. `PaymentAction.tsx` loads Razorpay Standard Checkout. PUT `/api/payment` checks HMAC-SHA256 over `orderId|paymentId` using the key secret with a timing-safe comparison. Follow [Checkout verification](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/). The server checks order notes, payment ID, currency, amount and captured status via Razorpay. Still require durable local order binding at creation and reconciliation for interrupted callbacks.
4. **No webhook URL exists.** Do not point a webhook at `/api/payment`. After implementing a reviewed receiver, open Razorpay **Account & Settings → Webhooks → Add New Webhook** in Test Mode. Enter its actual public HTTPS URL, generate a distinct random signing secret, configure both ends, choose supported capture, failure and refund events and enable alerts. Require [raw-body signature verification](https://razorpay.com/docs/webhooks/validate-test/), idempotent event IDs, replay and out-of-order tests, secret rotation for retries and reconciliation before acknowledgment. The existing webhook variable is parsed only.
5. Compare successful, dismissed, failed, reused and interrupted sandbox attempts against provider records, booking state, one payment, invoice, earnings and review access. Test cash request separately. It must remain pending until the assigned mechanic confirms. Test a sandbox refund and reconcile manually. No automatic refund or mechanic payout integration was established.
6. Only after merchant activation, KYC, webhook, recovery, refund and owner approval, generate a separate Live pair and Live webhook secret, configure the production account and domain, redeploy and monitor reconciliation. Never mix modes. Any mismatch stops launch.

## 9. Environment inventory

54 unique names including framework settings, test switches and unused template entries. Scope covers application code, project scripts, tests, Docker and service configuration, excluding internal dependencies and generic shell utilities. `src/lib/env.ts` validates a subset. Direct Node reads, Python settings and Hugging Face library settings also matter.

**Required** Y for the specified deployment, C when enabled, N optional, Auto supplied by runtime, Test isolated only. **Services** V Vercel, R Render realtime, T Render translation, M migration operator, L local tests. **Visibility** S secret/private, I nonsecret server configuration, P public browser build value, B public ID returned by backend. Never prefix secrets with `NEXT_PUBLIC_`. Omit means leave the entry out entirely. Never paste placeholders as production values.

### Core and email

| Name | Purpose | Required | Services | Visibility | Local | Production | Obtain and configure | Notes |
|---|---|---|---|---|---|---|---|---|
| `DATABASE_URL` | Connection URI | Y | V R M | S | `postgresql://<user>:<encoded-password>@localhost:5432/<db>` | `postgresql://<role>:<encoded-password>@<host>:<port>/<db>?sslmode=verify-full` | DB Connect, before migration | Use provider TLS options, separate users and endpoints per §4 |
| `BETTER_AUTH_SECRET` | Session signing | Y | V R | S | `<local-random>` | `<new-32-byte-random>` | Generate §3 before first deploy | Identical within one environment only, Zod minimum 32 characters |
| `BETTER_AUTH_URL` | Canonical app origin | Y | V R | I | `http://localhost:3000` | `https://app.example.com` | Reserve domain before V and R | No path or trailing slash, controls callbacks and CORS |
| `NODE_ENV` | Framework mode | Auto | V R | I | `development or test` | `production` | Next or host at run time | Let Next set it, never force development in production |
| `MECHNOW_EMAIL_PROVIDER` | Account mail selector | C | V | I | `smtp or resend` | `smtp or resend` | Choose before registration | Only exact smtp selects Nodemailer. Other values enter Resend path |
| `SMTP_HOST` | Outgoing mail host | C | V | I | `smtp.gmail.com` | `<SMTP hostname>` | SMTP provider before smtp | Use authorized provider |
| `SMTP_PORT` | SMTP port | C | V | I | `587` | `587 or 465` | SMTP provider before smtp | 465 implicit TLS, otherwise require STARTTLS |
| `SMTP_USER` | SMTP login | C | V | S | `<test mailbox>` | `<dedicated mailbox>` | Mail provider before smtp | Default sender |
| `SMTP_PASS` | Mail credential | C | V | S | `<test app password>` | `<new app password>` | Google Account or SMTP provider before smtp | Avoid normal login passwords |
| `SMTP_FROM` | Sender override | N | V | I | `omit` | `<authorized sender>` | Mail provider before smtp | Defaults to SMTP_USER |
| `RESEND_API_KEY` | Send account emails over HTTPS | C | V | S | `<test sending key>` | `<restricted sending key>` | Resend API Keys before resend | Required on non-SMTP production path |
| `RESEND_API_URL` | Resend endpoint | N | V | I | `https://api.resend.com/emails` | `omit for default` | Resend API before override | Only trusted endpoint, receives key |
| `EMAIL_FROM` | Resend sender | C | V | I | `<test sender>` | `<verified sender>` | Resend Domains before resend | Required for real delivery |

### Realtime and maps

| Name | Purpose | Required | Services | Visibility | Local | Production | Obtain and configure | Notes |
|---|---|---|---|---|---|---|---|---|
| `SOCKET_IO_URL` | Server URL validation only | N | V | I | `http://localhost:3100` | `omit or https://events.example.com` | After relay address exists | No connection uses it |
| `NEXT_PUBLIC_SOCKET_IO_URL` | Browser relay origin | C | V | P | `http://localhost:3100` | `https://events.example.com` | After secure topology, before build | Omit for polling, setting requires working cookie transport |
| `SOCKET_IO_PORT` | Relay listener | C | R | I | `3100` | `10000` | Render port settings before deploy | Set equal to PORT, server ignores PORT |
| `PORT` | Host listener assignment | Auto | R T | I | `8000 for T` | `10000 by default` | Render runtime | Docker uses it. Relay needs explicit alignment |
| `NEXT_PUBLIC_OSM_TILE_URL` | MapLibre raster template | N | V | P | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | `https://tiles.example.com/{z}/{x}/{y}.png` | Tile provider before build | Public template, check terms and credits |
| `NEXT_PUBLIC_OSM_EMBED_URL` | Mechanic service area iframe | N | V | P | `https://www.openstreetmap.org/export/embed.html` | `<compatible HTTPS embed URL>` | Map provider before build | Must accept bbox query |
| `NOMINATIM_URL` | Search and reverse base | N | V | I | `https://nominatim.openstreetmap.org` | `https://geo.example.com` | Geocoder before V | Absolute /search and /reverse replace base path |
| `NOMINATIM_USER_AGENT` | Geocoder identification | Y | V | I | `MechNowDev/1.0 (contact@example.com)` | `<product/version and real contact>` | Operator before geocoding | Default MECHNOW/1.0, supply actual monitored contact |
| `OSRM_URL` | Driving route base | C | V | I | `<local OSRM origin>` | `https://route.example.com` | Routing provider before V | Omit for no routed distance or ETA |

### Payments and storage

| Name | Purpose | Required | Services | Visibility | Local | Production | Obtain and configure | Notes |
|---|---|---|---|---|---|---|---|---|
| `PAYMENT_PROVIDER` | Checkout selector | Y | V | I | `mock` | `razorpay with test keys for staging` | Decide before V | Explicit only. Default mock can record simulated success. Never use blank or prod |
| `RAZORPAY_KEY_ID` | Orders API login and checkout ID | C | V | B | `<test key ID>` | `<matched account key ID>` | Razorpay Settings API Keys before testing | Public identifier returned by POST |
| `RAZORPAY_KEY_SECRET` | Orders authentication and checkout verification | C | V | S | `<test secret>` | `<matched private secret>` | Same key generation before checkout | Keep private |
| `RAZORPAY_WEBHOOK_SECRET` | Reserved webhook signing secret | N | V | S | `omit` | `omit until receiver exists` | Generate separately at webhook creation | Parsed only |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Redundant client identifier | N | V | P | `omit` | `omit` | No configuration needed | Parsed only, checkout takes keyId from response |
| `CLOUDINARY_CLOUD_NAME` | Reserved account name | N | none | I | `omit` | `omit` | Cloudinary Console after integration | No runtime consumer |
| `CLOUDINARY_API_KEY` | Reserved API identifier | N | none | I | `omit` | `omit` | Cloudinary API Keys after integration | No runtime consumer |
| `CLOUDINARY_API_SECRET` | Reserved upload signing secret | N | none | S | `omit` | `omit` | Cloudinary API Keys after integration | Rotate exposed secret, leave unset |

### Registration protection

| Name | Purpose | Required | Services | Visibility | Local | Production | Obtain and configure | Notes |
|---|---|---|---|---|---|---|---|---|
| `NEXT_PUBLIC_CAPTCHA_REQUIRED` | Turnstile switch | N | V | P | `false` | `true when configured` | Owner before build | Exact lowercase true enables server and browser |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Widget identifier | C | V | P | `<test site key>` | `<live site key>` | Cloudflare Turnstile before build | Must correspond to allowed hostname |
| `TURNSTILE_SECRET_KEY` | Turnstile validation | C | V | S | `<test secret>` | `<matching live secret>` | Cloudflare widget before build | Both keys required when enabled |
| `OTP_REQUIRED` | Customer mobile check | N | V | I | `false` | `true only after testing` | Owner before V | Only exact true enables |
| `OTP_PROVIDER_URL` | SMS send and verify API | C | V | I | `<sandbox HTTPS URL>` | `<approved HTTPS URL>` | Own provider before OTP | One endpoint, no redirects |
| `OTP_PROVIDER_TOKEN` | SMS bearer credential | C | V | S | `<sandbox token>` | `<production token>` | OTP provider before OTP | Private |

### Translation

| Name | Purpose | Required | Services | Visibility | Local | Production | Obtain and configure | Notes |
|---|---|---|---|---|---|---|---|---|
| `TRANSLATION_ENABLED` | Post-response and lazy translation | N | V | I | `false` | `true after all directions pass` | Operator after T tests | Disabled when unset |
| `TRANSLATION_SERVICE_URL` | FastAPI origin | C | V | I | `http://127.0.0.1:8000` | `https://translate.example.com` | Render service URL after T | Server calls absolute /translate |
| `TRANSLATION_SERVICE_API_KEY` | X-API-Key shared credential | C | V T | S | `<local random>` | `<new random>` | Generate §3 before T | Use identical value on V and T, distinct from auth |
| `TRANSLATION_MODEL_VERSION` | Cache and response contract | N | V T | I | `it2-200m-v1` | `it2-200m-v1` | Release owner before both | Bump both together on model or normalization changes |
| `HF_TOKEN` | Gated model access | C | T | S | `<read token>` | `<new scoped read token>` | HF Access Tokens before first download | Read by huggingface_hub, never send to V |
| `HF_HOME` | Model cache root | N | T | I | `omit for user cache` | `/service/models` | Docker default or disk mount before T | Ensure writable by inference |
| `CPU_THREADS` | Torch CPU threads | N | T | I | `4` | `<positive integer>` | Capacity test before T | Default 4, tune to allocated CPUs |
| `EN_INDIC_MODEL` | Forward model override | N | T | I | `omit` | `omit` | HF reviewed repo before change | Defaults in §5 |
| `EN_INDIC_REVISION` | Forward commit override | N | T | I | `omit` | `<approved commit hash>` | HF Files and versions before change | Pair with repo override |
| `INDIC_EN_MODEL` | Reverse model override | N | T | I | `omit` | `omit` | HF reviewed repo before change | Separate access gate |
| `INDIC_EN_REVISION` | Reverse commit override | N | T | I | `omit` | `<approved commit hash>` | HF Files and versions before change | Pin reviewed revision |
| `PYTHONUNBUFFERED` | Immediate logs | Auto | T | I | `omit` | `1` | Dockerfile during build | Python runtime setting |

### Only for isolated tests

| Name | Purpose | Required | Services | Visibility | Local | Production | Obtain and configure | Notes |
|---|---|---|---|---|---|---|---|---|
| `BENCHMARK_WORKER_PID` | Windows RSS sampling | Test | L | I | `<local Uvicorn PID>` | `omit` | Get-NetTCPConnection after startup | benchmark.py |
| `MECHNOW_ADMIN_TEST` | Admin DB suite | Test | L | I | `1` | `omit` | Operator before Vitest | Disposable localhost only |
| `MECHNOW_BOOKING_TEST` | Booking and service area suites | Test | L | I | `1` | `omit` | Operator before Vitest | Disposable DB only |
| `MECHNOW_RACE_TEST` | Concurrent write tests | Test | L | I | `1` | `omit` | Operator before Vitest | Disposable DB only |
| `TRANSLATION_TEST_DATABASE_URL` | Integration database | Test | L | S | `postgresql://<user>:<password>@127.0.0.1:55487/<testdb>` | `omit` | Local test cluster before tests | Writes fixture data |
| `TEST_INFERENCE_URL` | Real browser test override | Test | L | I | `http://127.0.0.1:8000` | `omit` | Local worker before --real | Only scripts/check-translation.mjs |

### Local to hosted transition

| Variable | Local value type | Production value source |
|---|---|---|
| `DATABASE_URL` | `postgresql://<user>:<encoded-password>@localhost:5432/<db>` | DB Connect, before migration — `postgresql://<role>:<encoded-password>@<host>:<port>/<db>?sslmode=verify-full` |
| `BETTER_AUTH_SECRET` | `<local-random>` | Generate §3 before first deploy — `<new-32-byte-random>` |
| `BETTER_AUTH_URL` | `http://localhost:3000` | Reserve domain before V and R — `https://app.example.com` |
| `SMTP_PASS` | `<test app password>` | Google Account or SMTP provider before smtp — `<new app password>` |
| `SOCKET_IO_URL` | `http://localhost:3100` | After relay address exists — `omit or https://events.example.com` |
| `NEXT_PUBLIC_SOCKET_IO_URL` | `http://localhost:3100` | After secure topology, before build — `https://events.example.com` |
| `RAZORPAY_KEY_ID` | `<test key ID>` | Razorpay Settings API Keys before testing — `<matched account key ID>` |
| `RAZORPAY_KEY_SECRET` | `<test secret>` | Same key generation before checkout — `<matched private secret>` |
| `CLOUDINARY_API_SECRET` | `omit` | Cloudinary API Keys after integration — `omit` |
| `TRANSLATION_SERVICE_URL` | `http://127.0.0.1:8000` | Render service URL after T — `https://translate.example.com` |
| `HF_TOKEN` | `<read token>` | HF Access Tokens before first download — `<new scoped read token>` |

For the proposed Render hostname in the table, §6 authentication changes are mandatory. With a reverse proxy use the app origin instead. Rotate provider tokens, use new production passwords and keep staging separate. Collect DB and account credentials first, service origins after provisioning, then public build inputs. Save in each hosting dashboard, restart or redeploy Render and redeploy Vercel. No production dotenv file belongs in Git.

## 10. Acceptance

These are release checks, **not recorded passes**. Use two browser profiles and a third admin session, separate staging accounts and synthetic documents. Record commit, provider mode, time, expected/actual result and sanitized evidence for each. Repeat non-destructive smoke checks on the final domain. Do not run fixture scripts against production.

- [ ] **Public** — check homepage, metadata, navigation, service selection, help/contact links where present, directory, public profiles, login return and unknown routes. Test keyboard, focus, long addresses and 375, 768, 1024 and 1440 px widths. Inspect public responses for private data.
- [ ] **Authentication** — verify customer and mechanic signup, invalid passwords, email verification, duplicate email, password reset, session refresh and logout. Verify admin login, correct logo destinations and rejection of cross-role routes, private documents and another customer's booking. Test pending-request warning and in-progress logout protection.
- [ ] **Database** — verify §4 journal, foreign keys, TLS, active categories, backup restore, health and pool headroom under concurrent reads. Confirm records survive service restarts.
- [ ] **Customer** — dashboard, saved profile, garage create/edit/remove, map search and filters, verified available mechanics, current location and manual pin, now and scheduled bookings, history, chat and notification reads. Verify only permitted actions appear.
- [ ] **Mechanic** — complete application and resume, verify service area, services, vehicle types, profile, availability and online/offline discovery. Check new requests, accept once under concurrent attempts, decline a different request, active jobs, messaging, live GPS permissions, marker overlap, routing fallback, completed work, earnings and review display.
- [ ] **Both roles** — follow requested → accepted → on the way → arrived → estimate pending → approved → service in progress → completed. Separately reject and revise an estimate, cancel an eligible booking and reject invalid transitions. Confirm real status/history on both pages, no unauthorized GPS after completion.
- [ ] **Admin** — dashboard, scoped document review, application decisions, customers, mechanics, suspension and reactivation, booking visibility, complaints, service category edits, payment records, reports and action history. Test duplicate categories and non-admin denial.
- [ ] **Relay** — verify §6 handshake, authenticated updates, reconnect after switching networks, lost session denial, cross-booking denial, room leave, duplicate/replayed chat, notifications, location freshness, offline discovery and last-device disconnect. Stop the staging relay and verify polling recovery. Recheck old rooms after a job ends.
- [ ] **Real inference** — after both grants run §5 and check each row below using a new chat message and booking description. Change recipient language, compare with a fluent reviewer, choose View original, reload history and confirm saved `content_translations` rows for the intended target and version. Simulate worker timeout in staging. Original content must arrive, remain unchanged and allow recovery. Mocks do not count.

| Language | English to target | Target to English |
|---|---|---|
| Hindi | Please come quickly. → Hindi | कृपया जल्दी आइए। → English |
| Marathi | My bike broke down. → Marathi | माझी दुचाकी बंद पडली आहे. → English |
| Kannada | The tyre is flat. → Kannada | ಟೈರ್ ಪಂಕ್ಚರ್ ಆಗಿದೆ. → English |
| Tamil | I need help. → Tamil | எனக்கு உதவி வேண்டும். → English |

- [ ] Test Romanized Hindi such as `Aa rha hu raste me hi hu`, unknown words and mixed scripts. Verify source detection, meaningful output or explicit original fallback. Test the remaining pivot directions, stale cache invalidation and duplicate requests.
- [ ] **Integrations** — verify real inbox, conditional CAPTCHA and OTP, file size and ownership, attribution and geocoder limits, routed distance versus unavailable route. Mark Cloudinary unavailable until implemented. Run §8 Razorpay Test, failed/duplicate/recovery and cash flows. Verify one invoice, gross minus fee equals net, eligible review only once. Webhook and refund automation remain blocked.
- [ ] **Release decision** — record unresolved gates, backup restore time, owners, budget alerts and rollback target. No public launch with fake settlement, exposed credentials or unresolved required capabilities.

## 11. Cost

Official list prices checked **19 December 2026**. USD per month unless specified. Verify region, currency, taxes, plan changes, quotas and annual commitments at checkout. Free allocations can change. Trial credits expire and are excluded from estimates.

| Component | Allowance and paid basis | Decision |
|---|---|---|
| [Vercel](https://vercel.com/pricing) | [Hobby](https://vercel.com/docs/plans/hobby) personal noncommercial only. Pro starts at $20 including $20 usage credit, plus applicable seats and overages | Budget for commercial web hosting, functions and transfer |
| [Render](https://render.com/pricing) | [Free](https://render.com/docs/free) 512 MB, shared 750 hours per workspace, sleep after 15 idle minutes, no disk. Paid compute per service from $7 for 512 MB, $25 for 2 GB, $85 for 4 GB, $135 for 8 GB. Disk $0.25/GB monthly | Persistent relay if enabled. CPU worker if AI enabled. Cold start and memory rule out free inference. Add workspace, builds and traffic |
| [Neon](https://neon.com/pricing) | Free 100 CU-hours, 1 GB storage and 5 GB transfer per project subject to [plan limits](https://neon.com/docs/introduction/plans). Launch $0.106/CU-hour plus $0.35/GB-month storage | Managed DB required. Include polling, backups and transfer |
| [Supabase](https://supabase.com/pricing) | Free two active projects, 500 MB DB each, pause after a week inactive. Pro starts $25 with $10 compute credits | Alternative to Neon, add compute and overages |
| [Hugging Face](https://huggingface.co/pricing) | Repository access subject to grants and download limits. No hosted inference API in this deployment | Budget Render CPU, RAM, disk and bandwidth. Hosted endpoints would cost extra |
| [Cloudinary](https://cloudinary.com/pricing) | Free 25 monthly credits shared across usage | Optional future integration. Current files consume DB storage |
| [Resend](https://resend.com/pricing) and [Gmail](https://support.google.com/mail/answer/22839?hl=en) | Resend free 3,000/month, 100/day. Gmail subject to mailbox sending limits | Transactional delivery required. Budget paid capacity beyond limits |
| [Razorpay India](https://razorpay.com/pricing/) | Standard listed fee 2% plus applicable GST, check method and merchant contract | Only for actual payments. Separate from MECHNOW commission |
| [Domain](https://www.cloudflare.com/products/registrar/) | Registration and renewal vary by TLD, usually annual | Existing domain can avoid a new purchase. Check renewal cost |

Illustration for capacity planning only — $20 web + $7 relay + $135 worker = **$162/month** before database, disk, bandwidth, extra workspaces, email, taxes, domain, payment fees and optional SMS or map services. A 6 GB disk adds $1.50. Measure both models and relay memory before selecting sizes. A restricted web-only rehearsal can defer both Render services.

## 12. Troubleshooting

Use **V** for Vercel Deployments → Build Logs or Project → Logs for runtime, **T/R** for the corresponding Render Events, Logs and Metrics, **D** for database console logs and connection metrics, **B** for browser Network/Console, **P** for provider events. Record time, deployment and sanitized status only.

| Symptom | Likely cause and logs | Verify and repair |
|---|---|---|
| Build failed or missing dependency | V install, wrong root or omitted dev packages | Compare Node major, lockfile, shared JSON and first failed import. Run clean §3 and restore root install |
| Missing variable or Zod error | V scope or invalid empty URL | Compare names and scope with §9. Omit unused URLs, supply valid origins then rebuild |
| Database unavailable or health 503 | V/D bad endpoint, missing grants | Check direct identity and pooled role separately. Verify category read and migration journal |
| Auth callback error | B/V wrong host, expired link or secret mismatch | Inspect redirect host and cookie scope. Correct HTTPS origins, restart both, request fresh link |
| HTTP 500 | V runtime exception | Match request time to route and first error, check schema and provider response. Roll back regression |
| Function timeout | V/T/D cold inference, blocked connection or long transaction | Measure each dependency, reduce latency, disable optional translation and retest. Review duration limits |
| Model download failed | T network or unwritable disk | Check startup error class, outbound access, free space and mount permissions. Restart after correction |
| HF 401 or invalid token | T/P missing or revoked token | Check active token owner and scope privately, replace in T and restart |
| HF 403 | T/P gated permission | Open both model pages as token owner, request missing grant and verify token permission |
| Repository or revision missing | T override mismatch or restricted visibility | Compare exact case and commit with §5 and test authenticated access |
| Out of memory | T memory peak or multiple workers | Inspect exit and RSS, use one worker, benchmark larger approved capacity |
| Cold start or degraded health | T empty cache, sleeping or one direction failed | Compare model status and boot time. Resolve access, persist cache and test restart |
| Wrong start command or port | T import failure or listener absent | Verify service root, Docker CMD, one worker and all-interface PORT binding |
| Translation timeout | V/T queue pressure or download | Compare warm single and batch times to 15 seconds. Reduce load and retest fallback |
| Unsupported pair | T 422 or original returned | Check exact language codes and pivot access. Use supported pair and check recipient preference |
| Relay refused or wrong URL | R/B listener or stale build | Test §6 polling against HTTPS origin. Align ports and rebuild public URL |
| CORS failure | R/B origin mismatch | Compare actual Origin and credential headers to BETTER_AUTH_URL. Correct exact origin |
| Upgrade fails | B/R proxy strips Upgrade | Verify 101 and path with polling enabled. Repair proxy and idle timeout |
| Socket auth failure | B/R missing cookie, invalid DB session | Verify cookie presence without copying, same signing secret, expiry and §6 topology |
| Reconnect fails | B/R lost rooms, auth expired or sleeping instance | Check identity, reconnect, rejoin and compare HTTP history. Investigate replay before rollout |
| PostgreSQL connection refused | D wrong host, IPv6, firewall or suspended compute | Verify provider status, network and port from each runtime. Use compatible endpoint |
| Invalid DB password | D role, encoding or rotated password | Check direct login privately and encode components once. Update all consumers |
| TLS error | D/V missing CA or wrong hostname | Validate chain and hostname using provider CA. Keep verification enabled |
| Migration failed | D/operator permissions, locks or drift | Stop writers, compare journal and SQL to backup lab, repair forward under review |
| Missing table | D wrong branch or schema | Inspect database identity and search path. Apply reviewed pending migrations once |
| Too many connections | D/V/R multiplied pools | Compare active and queued connections. Use pooler, bound concurrency and reserve admin capacity |
| SMTP authentication | V/P wrong app password or TLS | Verify 2FA, permitted sender and port. Rotate app password or switch approved provider |
| Upload failure | B/V/D size, signature or access | Check request size and DB ownership. Cloudinary credentials cannot fix this implementation |
| Razorpay signature failure | V/P mixed modes or mismatched IDs | Compare order and payment privately against Test dashboard. Keep unpaid and reconcile via §8 |
| Turnstile failed | B/V/P hostname, expired token or keys | Verify widget domain, matching pair and flag. Rebuild and request fresh challenge |
| OTP failure | V/P provider contract or timeout | Verify bearer configuration and response flags using sandbox. Do not bypass verification |
| Geocoder 429 | V/P aggregate rate | Stop retries, honor provider delay, add shared limits or dedicated hosting |
| Map or route missing | B/V tile policy, provider or GPS permission | Check HTTPS template, attribution, permission and route response. Preserve manual address and honest fallback |

## 13. Recovery

1. **Contain** — restrict traffic, stop affected writes and automated deployments, note incident time, SHA, schema journal, symptoms and last successful backups. Preserve evidence privately. Reconcile in-flight provider payments before retries.
2. **Web** — in Vercel Deployments select the last known compatible production release and use [Instant Rollback](https://vercel.com/docs/instant-rollback) if available. Confirm domain, health, auth and data access. Old builds can contain old public settings. Redeploy with current secrets if needed.
3. **Render** — open the affected service → Events, choose a known compatible deploy and [roll back](https://render.com/docs/rollbacks). For a transient fault use Manual Deploy → Restart service where available. Verify environment, disk, worker health, both model directions and socket rejoin. A process restart can replay events. Review auto-deploy settings before resuming.
4. **Source** — from a clean branch run `git switch -c recovery/mechnow` then `git revert <reviewed-commit-sha>` with the actual ordinary commit hash. Review changes, run §3, submit a PR and coordinate all three deployments. Do not remove applied migration history or force-push. Handle merges and migrations with explicit review.
5. **Database** — code rollback does not undo DDL or data writes. Prefer a compatible forward repair. For corruption restore a snapshot or point-in-time backup into a new isolated target. Reconcile later valid writes and payments, validate §4, then switch web and relay together during controlled downtime. Preserve the old database for investigation. Never use destructive schema synchronization as recovery.
6. **Operate** — check health, error rates, latency, socket churn, queue pressure, disk use, database pool and backups after each release. Review Vercel Usage, Render Billing/Metrics, DB consumption and provider quotas weekly. Set budget alerts before launch. Investigate unexpected traffic, persistent polling and repeated model downloads. Practice restores and rotate credentials under §3 on a regular schedule and immediately after exposure. Record release decisions and retest after dependency, model, domain or pricing changes.

## Search visibility at runtime

Set these variables on the Next.js server and restart or redeploy after changes. Keep the QA database isolated. Do not publish seeded accounts.

| Variable | Configuration |
| --- | --- |
| SEO_SITE_URL | Set https://www.mehcnow.online in production. The apex is normalized to www. Vercel production defaults to www when unset. Other environments fall back to BETTER_AUTH_URL then localhost. Check the exact domain before release. |
| SEO_NOINDEX | Set true on test and staging. Set false only on the intended public site. Preview deployments on Vercel also disable indexing. |
| SEO_REVIEWED_CITIES | Leave empty until editorial and supply review. Comma-separated approved city names enable eligible location pages. |
| GOOGLE_SITE_VERIFICATION | Optional public HTML verification token from Search Console. Supply only the content attribute value. DNS verification does not need this variable. |

After npm run build, start with npm start. With the same SEO_SITE_URL set in the test shell run node scripts/check-seo.mjs on a local instance in indexable mode. Check that /robots.txt references the canonical /sitemap.xml and that /faq and /services appear. When no approved supply matches, /locations should return 404. On staging verify noindex and an empty sitemap instead. Never point SEO_TEST_ORIGIN at a live customer deployment for a bulk smoke run.


## Hybrid mechanic discovery (2026-12-24)

Used-Agent: Codex

Server environment defaults in .env.example require no key or migration. EXTERNAL_MECHANIC_DISCOVERY_ENABLED=false disables external lookup. EXTERNAL_MECHANIC_OVERPASS_URL defaults to https://overpass.private.coffee/api/interpreter and EXTERNAL_MECHANIC_FALLBACK_URL is optional. Use approved HTTPS interpreter endpoints only. Set SEO_SITE_URL to the public origin. EXTERNAL_MECHANIC_CACHE_TTL_SECONDS defaults to 3600, EXTERNAL_MECHANIC_SEARCH_RADIUS_KM to 10, EXTERNAL_MECHANIC_MAX_RESULTS to 50 and EXTERNAL_MECHANIC_REQUEST_TIMEOUT_MS to 8000 per attempt. Allow over 17 seconds plus database time or reduce timeout for shorter hosting limits.

Check [instance policies](https://wiki.openstreetmap.org/wiki/Overpass_API#Public_Overpass_API_instances) and [fair use](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html). Contact the operator before scaling. Public capacity and coverage vary. Cold starts reset local limits and caches. Apply aggregate edge quotas across replicas or use a dedicated instance for sustained demand.

Run npm test -- tests/hybrid-discovery.test.ts. Against a seeded test instance run node scripts/check-discovery.mjs with DISCOVERY_TEST_ORIGIN set. Check /find-mechanic and /customer/find with a selected address, GPS, filters and reset. Confirm external pins, contact links and absence of booking, then test a failing interpreter on staging and confirm registered bookings remain reachable. Verify live results in a known mapped area before rollout.

Set EXTERNAL_MECHANIC_SITE_URL to your public origin to identify Overpass requests without changing SEO settings. Local QA used https://maps.mail.ru/osm/tools/overpass/api/interpreter with Private.coffee as fallback and 15000 ms per attempt. Allow over 31 seconds plus database time with this configuration. Check providers.osm before interpreting an empty list. An unavailable lookup can return HTTP 200 with partial=true. See discovery reliability below.


## Google Places evaluation - 2026-12-24

Used-Agent: Codex

For local evaluation only. Review the [Demo Key terms](https://cloud.google.com/terms/maps-platform/demo-project-terms) and [Places policies](https://developers.google.com/maps/documentation/places/web-service/policies). Use a personal account at [Google Maps Demo Key](https://developers.google.com/maps/demo-key). Verify the project has no billing attached. Restrict the key to Places API (New) and server IPs if supported. Do not upgrade or reuse this key elsewhere. The app cannot inspect billing status. Disable before changing credentials. Production builds always disable this provider.

Check DATABASE_URL points to a dedicated development database. Run npm run db:migrate after reviewing outstanding migrations. Set these server-only values in .env.local, filling the blank with the demo credential. Enable both flags only after verification.

```dotenv
GOOGLE_PLACES_ENABLED=false
GOOGLE_PLACES_API_KEY=
GOOGLE_PLACES_MODE=demo
GOOGLE_PLACES_UNBILLED_CONFIRMED=false
GOOGLE_PLACES_DAILY_REQUEST_LIMIT=80
GOOGLE_PLACES_REQUEST_TIMEOUT_MS=8000
```

Keep EXTERNAL_MECHANIC_DISCOVERY_ENABLED=true. Restart npm run dev. On /find-mechanic or /customer/find select a GPS or manual point, leave filters clear and press Search or Apply. The homepage Find a Mechanic form also triggers discovery. Google results appear below the directory. A refresh or shared link only loads MechNow and OSM, protecting the demo budget. For mocked checks run npm test -- tests/google-places.test.ts tests/google-card.test.tsx tests/hybrid-discovery.test.ts.

The local cap is 1-80 reservations per Pacific calendar day, including errors. Google documents 100 daily requests per supported Demo API, subject to change. Its demo guide does not specify a reset zone. Pacific midnight is an application convention. A 429 blocks that budget day. These counters are not Google billing meters.

[Nearby Search field masks](https://developers.google.com/maps/documentation/places/web-service/nearby-search) list places.id, places.displayName, places.formattedAddress, places.googleMapsUri and places.attributions as Pro. places.nationalPhoneNumber and places.regularOpeningHours raise the request to Enterprise under standard billing. See [global pricing](https://developers.google.com/maps/billing-and-pricing/pricing) and [India pricing](https://developers.google.com/maps/billing-and-pricing/india/). No paid mode implemented. Any future launch requires separate approval, new credentials, cost controls and review of display, privacy and public terms requirements.

## Discovery reliability - 2026-12-24

Used-Agent: Codex

GET /api/external-mechanics searches registered and eligible OSM sources without spending Google quota. Submitted POST searches use Google only in an explicitly confirmed local demo. Google remains disabled on all production builds. Do not install demo credentials in Vercel. No database change is needed for this reliability update.

Use EXTERNAL_MECHANIC_OVERPASS_URL=https://overpass.private.coffee/api/interpreter with optional EXTERNAL_MECHANIC_FALLBACK_URL=https://maps.vk.com/osm/tools/overpass/api/interpreter after operator and data residency review. These are independent public instances without an SLA. A blank fallback disables retries. Start with a 10 km search, EXTERNAL_MECHANIC_REQUEST_TIMEOUT_MS=8000 per attempt and a function deadline allowing both attempts plus jitter and database time. Redeploy after editing environment values. Public upstream capacity is limited. Monitor request volumes and coordinate with operators before scaling.

Smoke-test a known area with a GET query such as ?location=18.52,73.85&range=10. Inspect providers, partial, failures and X-Correlation-ID. Confirm the server-rendered directory continues to show eligible members. On staging use controlled upstream failures to verify HTTP 200 with registered data, no additional calls during cooldown and a recovery probe. Never log credentials, URLs with query parameters, or search coordinates. Roll back the deployment or disable external discovery with EXTERNAL_MECHANIC_DISCOVERY_ENABLED=false if needed.
