# December 16 · Local PostgreSQL and Edge

- scripts/check-onboarding.mjs passed, including verification links, customer profile and vehicle creation, mechanic saved-step reload, document upload, submission, admin approval and suspension. The --reject run passed separately. Test accounts remain in development, with reviewer privileges removed.
- Approved mechanics appeared in the Pune search. Pending, suspended and rejected accounts were excluded. Acceptance returned 403 for restricted accounts and 503 for approved accounts pending dispatch.
- Mobile, tablet and desktop public routes had no observed horizontal overflow. Screenshots in ../screenshots/2026-12-16-home-{360,768,1440}.png.
- Two Vitest checks passed for city and radius matching. Live OTP, email delivery, GPS permissions and real document review remain unverified.
