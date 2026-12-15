# Security Requirements

- Authenticate and authorize on the server for every protected operation.
- Enforce role and resource ownership in business/API layers, not UI conditionals.
- Never allow public ADMIN assignment.
- Validate and normalize untrusted input with Zod; use parameterized ORM operations.
- Restrict uploads by size, type, ownership, and private storage policy; do not expose verification documents.
- Protect payment callbacks with provider signature verification and idempotency; mock mode must be explicit.
- Rate-limit login, reset, booking, upload, and other abuse-sensitive operations.
- Use secure session cookies, CSRF protections appropriate to auth setup, safe redirects, and secure headers.
- Keep secrets in environment configuration; commit only placeholder `.env.example` values.
- Audit administrator writes and important lifecycle transitions.
- Apply least privilege to database and storage credentials; establish backup and retention practices before production.

Current state: requirements only. No security control has been implemented or verified yet.
