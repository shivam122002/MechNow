# MechNow error handling

## Local verification · 19 December 2026

- TypeScript, ESLint, Node relay syntax and production build passed. Vitest passed 108 tests across 17 files with all DB switches enabled. FastAPI passed 11 tests with one TestClient deprecation warning.
- The isolated PostgreSQL run applied the migration journal and injected a notification constraint violation during competing booking requests. One request succeeded, one conflicted, the notification failed and the booking remained.
- Production Edge smoke checked missing (404), denied (403) and maintenance (200) at widths 375, 768 and 1440. Separate Edge component checks covered all six variants at 375, 768, 1024 and 1440, checking width, button visibility and applicable retry callbacks. Global failure rendering was tested with a synthetic exception.
- Synthetic session redirects passed for guest, customer, mechanic and admin. Local Socket.IO rejected a guest connection and an unrelated admin room join and accepted both participants before and after reconnect. These tests do not establish cross-domain cookie support.
- Test doubles exercised payment capture, SMTP failure, geocoder outage and translation provider failures. No production charges, credentials, provider accounts or migrations were used for these checks.

19 December 2026 · Used-Agent: Codex

## Request boundaries

Every current API route exports its HTTP methods through `api(module, method, handler)` from `src/server/errors.ts`. The 16 files cover admin, auth, booking location, messages, routing, translation, acceptance, customer, geocoding, health, mechanic, notifications, payment, logout, logout checks and profile. Successful JSON, cookies, redirects and document downloads pass through. Keep authentication, resource ownership and suspended-account checks inside the handler or service. A route wrapper does not grant access.

For compatibility with forms that consume a string in `error`, the wire format is flat. Better Auth clients also receive `message`. Failed responses are no-store, with a matching X-Request-ID. For example:

```json
{
  "success": false,
  "error": "Check the highlighted details and try again.",
  "message": "Check the highlighted details and try again.",
  "code": "INVALID_FIELDS",
  "category": "VALIDATION_ERROR",
  "fields": {"registration": ["Check this value."]},
  "correlationId": "example-request-id",
  "retryable": false
}
```

| Condition | Category or code | Handling |
|---|---|---|
| Invalid fields, file size | VALIDATION_ERROR, INVALID_FIELDS, UPLOAD_ERROR | 400/422 or 413. Keep safe form state and identify invalid fields. |
| Session, permissions, missing resource | AUTHENTICATION_ERROR, AUTHORIZATION_ERROR, NOT_FOUND | 401, 403, 404. Preserve ownership-masking 404s. Avoid account disclosures. |
| Duplicate, FK conflict, serialization or deadlock | CONFLICT, RECORD_CONFLICT | 409. Refresh the authoritative record before acting again. |
| Throttling | RATE_LIMIT | 429. Respect Retry-After. |
| Unavailable DB, missing schema | DATABASE_ERROR, SCHEMA_UNAVAILABLE | 503 or 500. Check connectivity and migration history. |
| Network or upstream | NETWORK_ERROR, EXTERNAL_SERVICE_ERROR | 502/503/504. Bound work with timeouts. |
| Checkout | PAYMENT_ERROR | Confirm status before attempting another charge. |
| Relay and inference | REALTIME_ERROR, TRANSLATION_ERROR | Separate service logs. Preserve HTTP polling and originals. |
| Unclassified | INTERNAL_SERVER_ERROR, UNEXPECTED_FAILURE | 500. Never echo an exception. |

## Adding a feature

1. Validate inputs with a known schema, check the server session and scope queries to the actor. For an expected refusal use a reviewed, static 4xx message. Only trusted strings may be passed to the existing `{error: string}` adapter. Never pass provider text or user-supplied content.
2. Throw a typed AppError or a ZodError with known field names. For example `throw new AppError("CONFLICT", 409, "BOOKING_CHANGED")`. Keep diagnostic causes private. Add new codes and unit tests here. Return a Response on success.
3. Export the method, for example `export const POST = api("booking","POST",submit)`. Keep framework navigation exceptions outside service handlers. Throw to roll back failed transactions. Returning a response from a transaction commits preceding writes.
4. Show one accessible inline error. Keep safe input values, do not store secrets for retry, and clear errors on resubmission. Use WidgetBoundary for independent client widgets. Check narrow widths, keyboard access, duplicate actions and service failure.
5. Add failure tests for authorization, malformed input, provider timeouts and persistence after rollback. Never retry financial or booking writes automatically.

## Recovery UI

`src/components/errors/Recovery.tsx` uses the existing Wrench mark, a compact SVG car and interchangeable road signs. The shared route fallback covers root, customer, mechanic and admin errors. The global boundary supplies its own html and body. Server digests provide a support reference when numeric. Offline rendering uses browser network status. Browser offline detection cannot guarantee service reachability.

Unknown URLs use not-found. The /access-denied page invokes Next forbidden with experimental authInterrupts enabled. Existing role redirects still apply. /maintenance is an informational page returning 200. For an actual outage configure operational traffic control and a 503 with Retry-After upstream. /return-home uses current() and dashboard() server-side, returning a private 303 to the role dashboard or public home. If session lookup fails the safe destination is public. The FAQ is the public help destination.

## Reliability and observability

- Use the JSON request ID to find API errors. AsyncLocalStorage carries it into translation calls via X-Request-ID. The worker accepts UUIDs only. Background jobs may generate separate IDs. Next instrumentation logs numeric render digests. Do not log exception payloads, URLs, cookies, credentials, message text, coordinates, documents or payment data. Platform logs and third-party SDK output require separate review. No remote monitoring vendor is configured.
- Booking creation retains vehicle locks and duplicate checks. Transitions retain assignment locks and conditional updates. Notifications run under a nested Drizzle savepoint. A failed optional insert logs NOTIFICATION_WRITE_FAILED. A broken outer DB connection can still abort the booking. No durable notification replay queue exists.
- Socket joins use a five-second acknowledgement deadline and reconnect joins. Session checks fail closed on database errors. Chat events carry message and booking identifiers. Clients read persisted messages by authorized cursor and reuse client IDs on resend. Polling remains available. Test expiry and room revocation in the deployed topology. Multi-instance replay coordination is pending.
- Translation failures leave original content intact and use the existing retry UI and persisted translation status. The worker rejects empty output. Failure to load both models still prevents full readiness.
- Notification reads allow one jittered retry on transient gateway responses, respecting cancellation. No automatic POST retry. SMTP, Resend, OTP, geocoding, routing, translation and checkout use bounded calls. Map loading errors keep surrounding content available. Turnstile remains subject to Better Auth and provider behavior. Cloudinary and Firebase have no active adapters here.
- Razorpay verification requires the checkout signature plus matching provider order notes, payment ID, captured status, unrefunded amount and INR currency. See [order lookup](https://razorpay.com/docs/api/orders/fetch-with-id/) and [payment lookup](https://razorpay.com/docs/api/payments/fetch-with-id/). Provider access is bounded but currently holds the booking lock. No live payments, webhook recovery or durable order reconciliation are certified by these tests.

## Repeat the checks

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run build` and `node --check scripts/realtime-server.mjs` from root. In translation-service run `.\.venv\Scripts\python.exe -m pytest -q`. The Python client currently reports an httpx deprecation warning.

For integration tests use an **isolated disposable local PostgreSQL** cluster with a fresh database, no real data and sandbox-only credentials. Apply the checked-in migrations there only. Set DATABASE_URL and TRANSLATION_TEST_DATABASE_URL to the isolated database on 127.0.0.1:55487. Set MECHNOW_ADMIN_TEST, MECHNOW_BOOKING_TEST and MECHNOW_RACE_TEST to 1, PAYMENT_PROVIDER to mock. Run npm test. Inspect test totals for skips.

After building, run `node scripts/check-recovery.mjs` against a fresh empty migrated lab with Edge installed and ports 34271 and 34272 free. The script requires the exact disposable connection specified in its guard and an empty auth_user table. It creates synthetic sessions, profiles and a booking, starts local Next and Socket.IO processes, checks status, responsive layout, return destinations and room authorization, then shuts the processes down. Discard that lab afterwards. Never point these checks at development accounts or hosted production.

Release checks still include hosted session cookies, loss of connectivity during payment, provider sandbox, real inference in both directions, log retention/redaction, role-specific browser journeys and owner review.
