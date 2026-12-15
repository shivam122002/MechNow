# MVP Acceptance Criteria

All criteria are pending implementation and verification. Each should be demonstrated by automated tests and/or reproducible browser/API evidence. No mock third-party operation may be represented as production behavior.

| Area | Measurable acceptance criterion |
|---|---|
| Authentication | Customer and mechanic accounts can register/login/logout; reset/verification flows are provider-backed or transparently development logged; sessions are server validated; public registration cannot assign ADMIN. |
| Authorization | Automated API tests show unauthenticated access is rejected, role violations are rejected, and a user cannot read or mutate another user's vehicle/booking. |
| Customer workflow | Customer creates, edits, lists and deletes an owned vehicle; creates a booking with valid vehicle/service/problem/location; sees unique reference, status history and own booking details. |
| Mechanic workflow | Mechanic application is pending by default; only authorized admin can verify/reject; unverified/offline/incompatible mechanic cannot accept; verified eligible mechanic can accept one booking and update only valid transitions. |
| Admin workflow | Non-admin requests cannot access or mutate admin data; admin can review mechanic verification and bookings; every admin write creates an actor/time/action audit record. |
| Booking/matching | Invalid state transitions fail; matching honors active verification, availability and service compatibility; simultaneous acceptance attempts result in exactly one assigned mechanic; terminal bookings cannot be accepted. |
| Estimates | Mechanic submits nonnegative labor/parts/additional line items; customer can approve/reject only own booking's current estimate; revisions require fresh approval; amounts and actor history persist. |
| Service completion | Only valid assigned mechanic can complete an eligible booking; completion transition and timestamp persist; customer sees completion. |
| Payment records | Mock provider is explicitly labeled; a successful mock payment creates one idempotent payment record and computes commission/net from configured rules; no real payment claim absent verified provider signatures. |
| Reviews | Review allowed only for completed and qualifying paid booking; one review per booking; other users cannot review or alter it. |
| Security | Input schemas reject invalid data; ownership/role checks run server-side; private mechanic documents are not publicly accessible; secrets absent from tracked files; rate limits are applied to sensitive auth/booking actions. |
| Testing | Unit and integration tests cover state transitions, authorization, ownership and idempotency; Playwright covers a customer-to-mechanic-to-customer happy path and an admin guard; TypeScript/lint/build pass. |
| UI/UX | Reference repository is inspected and audited; layouts/components reflect verified reference patterns and approved palette; core views work at mobile and desktop widths with keyboard-visible focus and labeled controls. |

Verification results belong in `PROJECT_STATUS.md` and dated evidence under `competition/evidence/`.
