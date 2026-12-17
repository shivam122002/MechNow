# Razorpay initial integration

- Added an opt-in Razorpay provider path; `mock` remains the default.
- Server creates Razorpay Orders using the trusted completed booking estimate.
- Checkout responses are verified server-side with the Razorpay HMAC signature before settlement.
- Razorpay credentials remain environment-only; no secrets are committed.
- Live webhook handling is not enabled yet; webhook endpoint and durable event deduplication remain the next payment task.

Verification: typecheck passed, lint passed, Vitest passed (64 passed, 8 skipped). End-to-end Razorpay Test Mode checkout was not run because it requires a browser session and an eligible completed booking.
