# Invoice-ready payment records

- Added migration 0012 with provider order ID, provider payment ID, verified signature, and stable invoice number fields.
- Razorpay references are persisted only after server-side signature verification.
- Cash, mock, and Razorpay settlements generate an invoice number and expose payment method and amount on the customer booking detail.
- Sensitive card, CVV, UPI PIN, and wallet credentials are never stored.

Verification: Drizzle migration generated, typecheck passed, lint passed, and Vitest passed (64 passed, 8 skipped). Applying the migration to a production database and PDF invoice rendering remain pending.
