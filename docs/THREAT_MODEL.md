# Threat Model

Status: initial planning; validate against implementation before release.

| Asset | Threat | Required control |
|---|---|---|
| Accounts/sessions | Credential stuffing, session theft, reset abuse | Better Auth secure sessions, rate limits, secure reset and verification tokens |
| Customer vehicles/bookings | IDOR and data exposure | Server-side ownership checks and negative authorization tests |
| Mechanic documents | Public/private storage leak | Private object access, signed short-lived access, admin authorization and audit |
| Booking assignment | Race acceptance, forged status | Transactional conditional transition, actor validation and immutable history |
| Estimates/payment | Price tampering, replay, forged callback | Server-calculated amounts, provider signature check, idempotency and audit |
| Admin controls | Privilege escalation, insider misuse | No public admin signup, strong role checks, audit logs, least privilege |
| User-generated text/uploads | XSS, injection, malware/oversized content | Schema validation, output escaping, type/size limits, safe storage/scanning strategy |
| Location | Unwanted tracking or disclosure | Explicit permission, minimal retention, authorized visibility and opt-out/offline behavior |
| Integrations/secrets | Key exposure or provider abuse | Environment secrets, scoped keys, redaction, provider timeouts and failure handling |

Production launch requires implementation review and evidence for each applicable mitigation.
