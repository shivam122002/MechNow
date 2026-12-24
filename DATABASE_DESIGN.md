# MECHNOW Database Design

## 2026-12-19 · Translation persistence · Used-Agent: Codex

Migration 0013_brown_madame_hydra adds profiles.preferred_language (English by default), nullable bookings.problem_language and booking_messages.body_language for sender hints. No original text is replaced or backfilled. content_translations references exactly one booking or message with cascading deletion. Each subject, target and model version is unique. Processing, completed and failed rows record source language, attempt UUID and timestamps. Only completed rows carry output. The attempt guards late responses after claim expiry. Apply with `npm run db:migrate` before deploying app code. Disable translation to roll back behavior while retaining data.

Updated: 2026-12-18. Used-Agent: Codex.

## Implemented database

PostgreSQL with Drizzle. Definitions live in src/db/schema.ts and src/db/auth.ts. The inventory below is generated from migration 0012's Drizzle snapshot and reconciled with those definitions. It documents repository schema, not a fresh inspection of a running database. There are 18 tables and 13 numbered migrations, 0000–0012. Better Auth uses auth_user, auth_account, auth_session and auth_verification. Customer and mechanic data share profiles; separate customer_profile/mechanic_profile tables are not implemented.

Bookings store an aggregate integer estimate and scope; itemized estimates are pending. Amounts are currently treated as rupees by the application, multiplied by 100 for Razorpay orders. Location coordinates use text fields and JSON metadata, not PostGIS. Payments and earnings are unique per booking. Provider IDs are nullable and not unique. Invoice numbers are unique but generation uses a truncated booking UUID. Payment events and durable webhook deduplication tables are not implemented.

## Tables and columns

### admin_audit

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | uuid | Yes | No | gen_random_uuid() |
| actor | text | No | No | None |
| action | text | No | No | None |
| entity | text | No | No | None |
| target | text | No | No | None |
| note | text | No | No | None |
| created | timestamp with time zone | No | No | now() |

Foreign keys:

- actor → auth_user(id); delete no action; update no action.

Unique constraints:

None beyond primary key.

Indexes:

No explicit secondary indexes in snapshot.

### booking_locations

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | uuid | Yes | No | gen_random_uuid() |
| booking | uuid | No | No | None |
| user_id | text | No | No | None |
| latitude | text | No | No | None |
| longitude | text | No | No | None |
| accuracy | text | No | Yes | None |
| heading | text | No | Yes | None |
| speed | text | No | Yes | None |
| recorded_at | timestamp with time zone | No | No | now() |

Foreign keys:

- booking → bookings(id); delete no action; update no action.
- user_id → auth_user(id); delete no action; update no action.

Unique constraints:

None beyond primary key.

Indexes:

- booking_locations_participant: booking, user_id; unique; btree.
- booking_locations_recent: booking, recorded_at; non-unique; btree.

### bookings

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | uuid | Yes | No | gen_random_uuid() |
| owner | text | No | No | None |
| mechanic | text | No | No | None |
| vehicle | uuid | No | Yes | None |
| registration | text | No | No | None |
| business | text | No | No | None |
| service | text | No | No | None |
| address | text | No | No | None |
| service_point | text | No | Yes | None |
| location_data | jsonb | No | Yes | None |
| scheduled_at | timestamp with time zone | No | Yes | None |
| estimate | integer | No | Yes | None |
| scope | text | No | Yes | None |
| completed | timestamp with time zone | No | Yes | None |
| vehicle_label | text | No | Yes | None |
| problem | text | No | No | None |
| status | booking_status | No | No | 'REQUESTED' |
| created | timestamp with time zone | No | No | now() |

Foreign keys:

- owner → auth_user(id); delete no action; update no action.
- mechanic → profiles(id); delete no action; update no action.
- vehicle → vehicles(id); delete set null; update no action.

Unique constraints:

None beyond primary key.

Indexes:

No explicit secondary indexes in snapshot.

### complaints

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | uuid | Yes | No | gen_random_uuid() |
| booking | uuid | No | No | None |
| assigned | text | No | No | None |
| description | text | No | No | None |
| evidence | text | No | Yes | None |
| status | text | No | No | 'OPEN' |
| resolution | text | No | Yes | None |
| created | timestamp with time zone | No | No | now() |

Foreign keys:

- booking → bookings(id); delete no action; update no action.
- assigned → auth_user(id); delete no action; update no action.

Unique constraints:

None beyond primary key.

Indexes:

No explicit secondary indexes in snapshot.

### verification_decisions

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | uuid | Yes | No | gen_random_uuid() |
| applicant | text | No | No | None |
| actor | text | No | No | None |
| state | application_state | No | No | None |
| note | text | No | No | None |
| created | timestamp with time zone | No | No | now() |

Foreign keys:

- applicant → profiles(id); delete no action; update no action.
- actor → auth_user(id); delete no action; update no action.

Unique constraints:

None beyond primary key.

Indexes:

No explicit secondary indexes in snapshot.

### mechanic_earnings

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | uuid | Yes | No | gen_random_uuid() |
| booking | uuid | No | No | None |
| mechanic | text | No | No | None |
| gross | integer | No | No | None |
| platform_fee | integer | No | No | None |
| net | integer | No | No | None |
| created | timestamp with time zone | No | No | now() |

Foreign keys:

- booking → bookings(id); delete no action; update no action.
- mechanic → profiles(id); delete no action; update no action.

Unique constraints:

- mechanic_earnings_booking_unique: booking.

Indexes:

No explicit secondary indexes in snapshot.

### booking_messages

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | serial | Yes | No | None |
| booking | uuid | No | No | None |
| sender | text | No | No | None |
| client_id | uuid | No | No | None |
| body | text | No | No | None |
| created | timestamp with time zone | No | No | now() |

Foreign keys:

- booking → bookings(id); delete no action; update no action.
- sender → auth_user(id); delete no action; update no action.

Unique constraints:

None beyond primary key.

Indexes:

- booking_message_retry: booking, sender, client_id; unique; btree.
- booking_message_history: booking, id; non-unique; btree.
- booking_message_rate: sender, created; non-unique; btree.

### notifications

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | uuid | Yes | No | gen_random_uuid() |
| user_id | text | No | No | None |
| type | text | No | No | None |
| title | text | No | No | None |
| message | text | No | No | None |
| data | jsonb | No | No | '{}'::jsonb |
| related_booking_id | uuid | No | Yes | None |
| is_read | boolean | No | No | false |
| read_at | timestamp with time zone | No | Yes | None |
| created | timestamp with time zone | No | No | now() |

Foreign keys:

- user_id → auth_user(id); delete no action; update no action.
- related_booking_id → bookings(id); delete no action; update no action.

Unique constraints:

None beyond primary key.

Indexes:

- notifications_user_created: user_id, created; non-unique; btree.
- notifications_user_unread: user_id, is_read; non-unique; btree.
- notifications_event_once: user_id, type, related_booking_id; unique; btree.

### payments

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | uuid | Yes | No | gen_random_uuid() |
| booking | uuid | No | No | None |
| amount | integer | No | No | None |
| provider | text | No | No | 'mock' |
| provider_order_id | text | No | Yes | None |
| provider_payment_id | text | No | Yes | None |
| provider_signature | text | No | Yes | None |
| invoice_number | text | No | Yes | None |
| status | payment_status | No | No | 'PENDING' |
| idempotency_key | text | No | No | None |
| actor | text | No | Yes | None |
| paid_at | timestamp with time zone | No | Yes | None |
| created | timestamp with time zone | No | No | now() |

Foreign keys:

- booking → bookings(id); delete no action; update no action.
- actor → auth_user(id); delete no action; update no action.

Unique constraints:

- payments_booking_unique: booking.
- payments_invoice_number_unique: invoice_number.
- payments_idempotency_key_unique: idempotency_key.

Indexes:

No explicit secondary indexes in snapshot.

### profiles

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | text | Yes | No | None |
| submitted | timestamp with time zone | No | Yes | None |
| online | boolean | No | No | false |
| revision | integer | No | No | 0 |
| offers | jsonb | No | Yes | None |
| step | integer | No | No | 2 |
| state | application_state | No | No | 'DRAFT' |
| data | jsonb | No | No | '{}'::jsonb |
| files | jsonb | No | No | '{}'::jsonb |
| note | text | No | Yes | None |

Foreign keys:

- id → auth_user(id); delete no action; update no action.

Unique constraints:

None beyond primary key.

Indexes:

No explicit secondary indexes in snapshot.

### restrictions

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | text | Yes | No | None |
| suspended | boolean | No | No | None |

Foreign keys:

- id → auth_user(id); delete no action; update no action.

Unique constraints:

None beyond primary key.

Indexes:

No explicit secondary indexes in snapshot.

### reviews

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| booking | uuid | Yes | No | None |
| submitted | timestamp with time zone | No | Yes | None |
| moderation | text | No | No | 'VISIBLE' |
| rating | integer | No | No | None |
| comment | text | No | No | None |

Foreign keys:

- booking → bookings(id); delete no action; update no action.

Unique constraints:

None beyond primary key.

Indexes:

No explicit secondary indexes in snapshot.

### service_categories

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | uuid | Yes | No | gen_random_uuid() |
| name | text | No | No | None |
| description | text | No | No | '' |
| types | text[] | No | No | '{"Bike","Scooter","Car","Truck"}' |
| active | boolean | No | No | true |

Foreign keys:

None.

Unique constraints:

- service_categories_name_unique: name.

Indexes:

No explicit secondary indexes in snapshot.

### vehicles

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | uuid | Yes | No | gen_random_uuid() |
| owner | text | No | No | None |
| registration | text | No | No | None |
| model | text | No | No | None |
| make | text | No | Yes | None |
| type | text | No | Yes | None |

Foreign keys:

- owner → auth_user(id); delete no action; update no action.

Unique constraints:

- vehicles_registration_unique: registration.

Indexes:

No explicit secondary indexes in snapshot.

### auth_account

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | text | Yes | No | None |
| user_id | text | No | No | None |
| provider_id | text | No | No | None |
| account_id | text | No | No | None |
| password | text | No | Yes | None |
| access_token | text | No | Yes | None |
| refresh_token | text | No | Yes | None |
| id_token | text | No | Yes | None |
| access_token_expires_at | timestamp with time zone | No | Yes | None |
| refresh_token_expires_at | timestamp with time zone | No | Yes | None |
| scope | text | No | Yes | None |
| created_at | timestamp with time zone | No | No | now() |
| updated_at | timestamp with time zone | No | No | now() |

Foreign keys:

- user_id → auth_user(id); delete cascade; update no action.

Unique constraints:

None beyond primary key.

Indexes:

No explicit secondary indexes in snapshot.

### auth_session

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | text | Yes | No | None |
| user_id | text | No | No | None |
| token | text | No | No | None |
| expires_at | timestamp with time zone | No | No | None |
| ip_address | text | No | Yes | None |
| user_agent | text | No | Yes | None |
| created_at | timestamp with time zone | No | No | now() |
| updated_at | timestamp with time zone | No | No | now() |

Foreign keys:

- user_id → auth_user(id); delete cascade; update no action.

Unique constraints:

- auth_session_token_unique: token.

Indexes:

No explicit secondary indexes in snapshot.

### auth_user

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | text | Yes | No | None |
| email | text | No | No | None |
| name | text | No | No | None |
| email_verified | boolean | No | No | false |
| image | text | No | Yes | None |
| mobile | text | No | Yes | None |
| role | user_role | No | No | 'CUSTOMER' |
| created_at | timestamp with time zone | No | No | now() |
| updated_at | timestamp with time zone | No | No | now() |

Foreign keys:

None.

Unique constraints:

- auth_user_email_unique: email.

Indexes:

No explicit secondary indexes in snapshot.

### auth_verification

| Column | PostgreSQL type | Primary key | Nullable | Default |
|---|---|---|---|---|
| id | text | Yes | No | None |
| identifier | text | No | No | None |
| value | text | No | No | None |
| expires_at | timestamp with time zone | No | No | None |
| created_at | timestamp with time zone | No | No | now() |
| updated_at | timestamp with time zone | No | No | now() |

Foreign keys:

None.

Unique constraints:

None beyond primary key.

Indexes:

No explicit secondary indexes in snapshot.

## Enumerations

- booking_status: REQUESTED, SEARCHING_MECHANIC, MECHANIC_ASSIGNED, ACCEPTED, ON_THE_WAY, ARRIVED, ESTIMATE_PENDING, ESTIMATE_APPROVED, SERVICE_IN_PROGRESS, COMPLETED, PAYMENT_PENDING, PAYMENT_COMPLETED, CANCELLED, REJECTED, EXPIRED, DISPUTED.
- payment_status: PENDING, SUCCEEDED, FAILED, CASH_CONFIRMED.
- application_state: DRAFT, UNDER_REVIEW, PENDING_VERIFICATION, APPROVED, REJECTED, SUSPENDED, COMPLETE.
- user_role: CUSTOMER, MECHANIC, ADMIN.

## Relationships

A user has at most one profile and restriction record, and may own many vehicles, sessions, accounts and bookings. A booking may have one payment, earnings record and review. Notifications, messages, complaints and participant locations reference bookings. Removing a vehicle sets its booking reference to NULL; copied registration/vehicle labels remain. Authentication account/session ownership cascades on user deletion. Other foreign-key delete behavior is listed per table. No standalone many-to-many service join table exists: mechanic offerings are stored in profiles.offers JSON.

```mermaid
erDiagram
  admin_audit {
    uuid id PK
    text actor
    text action
    text entity
    text target
    text note
    timestamp_with_time_zone created
  }
  booking_locations {
    uuid id PK
    uuid booking
    text user_id
    text latitude
    text longitude
    text accuracy
    text heading
    text speed
    timestamp_with_time_zone recorded_at
  }
  bookings {
    uuid id PK
    text owner
    text mechanic
    uuid vehicle
    text registration
    text business
    text service
    text address
    text service_point
    jsonb location_data
    timestamp_with_time_zone scheduled_at
    integer estimate
    text scope
    timestamp_with_time_zone completed
    text vehicle_label
    text problem
    booking_status status
    timestamp_with_time_zone created
  }
  complaints {
    uuid id PK
    uuid booking
    text assigned
    text description
    text evidence
    text status
    text resolution
    timestamp_with_time_zone created
  }
  verification_decisions {
    uuid id PK
    text applicant
    text actor
    application_state state
    text note
    timestamp_with_time_zone created
  }
  mechanic_earnings {
    uuid id PK
    uuid booking
    text mechanic
    integer gross
    integer platform_fee
    integer net
    timestamp_with_time_zone created
  }
  booking_messages {
    serial id PK
    uuid booking
    text sender
    uuid client_id
    text body
    timestamp_with_time_zone created
  }
  notifications {
    uuid id PK
    text user_id
    text type
    text title
    text message
    jsonb data
    uuid related_booking_id
    boolean is_read
    timestamp_with_time_zone read_at
    timestamp_with_time_zone created
  }
  payments {
    uuid id PK
    uuid booking
    integer amount
    text provider
    text provider_order_id
    text provider_payment_id
    text provider_signature
    text invoice_number
    payment_status status
    text idempotency_key
    text actor
    timestamp_with_time_zone paid_at
    timestamp_with_time_zone created
  }
  profiles {
    text id PK
    timestamp_with_time_zone submitted
    boolean online
    integer revision
    jsonb offers
    integer step
    application_state state
    jsonb data
    jsonb files
    text note
  }
  restrictions {
    text id PK
    boolean suspended
  }
  reviews {
    uuid booking PK
    timestamp_with_time_zone submitted
    text moderation
    integer rating
    text comment
  }
  service_categories {
    uuid id PK
    text name
    text description
    text__ types
    boolean active
  }
  vehicles {
    uuid id PK
    text owner
    text registration
    text model
    text make
    text type
  }
  auth_account {
    text id PK
    text user_id
    text provider_id
    text account_id
    text password
    text access_token
    text refresh_token
    text id_token
    timestamp_with_time_zone access_token_expires_at
    timestamp_with_time_zone refresh_token_expires_at
    text scope
    timestamp_with_time_zone created_at
    timestamp_with_time_zone updated_at
  }
  auth_session {
    text id PK
    text user_id
    text token
    timestamp_with_time_zone expires_at
    text ip_address
    text user_agent
    timestamp_with_time_zone created_at
    timestamp_with_time_zone updated_at
  }
  auth_user {
    text id PK
    text email
    text name
    boolean email_verified
    text image
    text mobile
    user_role role
    timestamp_with_time_zone created_at
    timestamp_with_time_zone updated_at
  }
  auth_verification {
    text id PK
    text identifier
    text value
    timestamp_with_time_zone expires_at
    timestamp_with_time_zone created_at
    timestamp_with_time_zone updated_at
  }
  auth_user ||--o{ admin_audit : "actor"
  bookings ||--o{ booking_locations : "booking"
  auth_user ||--o{ booking_locations : "user_id"
  auth_user ||--o{ bookings : "owner"
  profiles ||--o{ bookings : "mechanic"
  vehicles ||--o{ bookings : "vehicle"
  bookings ||--o{ complaints : "booking"
  auth_user ||--o{ complaints : "assigned"
  profiles ||--o{ verification_decisions : "applicant"
  auth_user ||--o{ verification_decisions : "actor"
  bookings ||--o| mechanic_earnings : "booking"
  profiles ||--o{ mechanic_earnings : "mechanic"
  bookings ||--o{ booking_messages : "booking"
  auth_user ||--o{ booking_messages : "sender"
  auth_user ||--o{ notifications : "user_id"
  bookings ||--o{ notifications : "related_booking_id"
  bookings ||--o| payments : "booking"
  auth_user ||--o{ payments : "actor"
  auth_user ||--o| profiles : "id"
  auth_user ||--o| restrictions : "id"
  bookings ||--o| reviews : "booking"
  auth_user ||--o{ vehicles : "owner"
  auth_user ||--o{ auth_account : "user_id"
  auth_user ||--o{ auth_session : "user_id"
```

## Maintenance and pending verification

### Preserved planning decisions

The former design proposed separate customer/mechanic profiles, mechanic documents, booking status history, estimate and estimate-line tables. These are proposals, not implemented tables. Current profiles/files JSON and admin_audit serve parts of that scope. Remaining design decisions include PostGIS versus indexed coordinates, retention, currency precision, cancellation policy and service-radius evolution. Planned safeguards include nonnegative money checks, coordinate-range constraints and workload indexes; do not assume they exist merely because validation runs in application code. Sensitive documents must remain private, and provider/webhook persistence requires a reviewed migration when implemented.

For any schema change update this inventory, relationships, indexes, migration history and diagram. Keep planned schema separate. Current migration-by-migration interpretation and complete database connection review are pending documentation reconstruction. No migrations were executed during reconstruction. Never infer database restore success from migration generation or a local migration command alone.


## Google Places evaluation - 2026-12-24

Used-Agent: Codex

Migration 0014_places_budget creates places_budget with a Pacific calendar day text primary key, integer requests and boolean blocked. No business, location or user data. Atomic PostgreSQL upsert reserves one slot before each outbound attempt and never refunds failures. Share one database across all workers using this demo key.
