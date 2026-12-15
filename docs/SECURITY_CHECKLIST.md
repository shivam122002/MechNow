# Security Checklist

- [ ] Server-side session verification on every protected route
- [ ] Role authorization and ownership checks on every resource operation
- [ ] Public registration cannot create administrator users
- [ ] Authentication and sensitive endpoints rate-limited
- [ ] Reset/verification tokens expire, are single-use, and are not logged
- [ ] Inputs validated; outputs safely rendered
- [ ] Upload type/size validation and private mechanic document access
- [ ] Booking state transitions actor-checked and transactionally protected
- [ ] Payment callback signatures verified and operations idempotent
- [ ] Admin actions and sensitive transitions audit-logged
- [ ] Secrets absent from repository and logs
- [ ] Security headers, cookie flags, CSRF strategy and safe redirect review
- [ ] Dependency and production configuration review
- [ ] Threat model reviewed against implemented routes and data

No item is checked until verified with implementation evidence.
