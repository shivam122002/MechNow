# Database Design

Planned PostgreSQL schema, implemented with Drizzle ORM and safe migrations. No database or migration exists yet.

## Core entities
- `user`: authentication identity, normalized email, role and account state.
- `customer_profile`; `mechanic_profile`: public/business details, coordinates, experience, verification status, availability.
- `mechanic_document`: private object reference and review metadata; never public URL exposure.
- `service_category`: configurable active catalog.
- `vehicle`: customer-owned vehicle attributes.
- `booking`: customer, vehicle, service, location, schedule, reference, status, assigned mechanic.
- `booking_status_history`: actor, previous/new state, timestamp and reason.
- `estimate` and `estimate_line_item`: versioned amounts, explanation and approval/rejection history.
- `payment`: provider reference, amount/currency, status, idempotency key and verified event metadata; mock clearly tagged.
- `review`: booking/customer/mechanic link with a unique booking constraint.
- `notification`, `admin_audit_log`, and provider/webhook records as needed.

## Integrity and access rules
Foreign keys and ownership relations; unique booking reference; unique review per booking; nonnegative money in integer minor units; valid coordinate ranges; explicit enum/check constraints; indexes for booking status, ownership, mechanic eligibility and location queries. Admin actions are audited. Payment and booking transitions are transactionally idempotent where appropriate. Sensitive documents remain private.

## Open design work
Choose geospatial approach (PostGIS vs indexed coordinates) based on hosting support; define retention policy, currency precision, cancellation policy, and service radius. Schema and migrations remain NOT_STARTED until implemented and reviewed.
