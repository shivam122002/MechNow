# MECHNOW Requirements

## Recipient translation · 2026-12-19 · Used-Agent: Codex

Customers and mechanics can choose English, Hindi, Marathi, Kannada or Tamil. Translate customer problem descriptions for assigned mechanics and incoming booking messages in either direction. Preserve original text, authorization, ordering and delivery during failure. Clearly identify machine output, allow toggling and retry, and keep provider credentials server-only. Model verification and language review are release requirements.

## Authority and scope
This document consolidates `Master_Prompt.txt`, planning records, the reference audit and implemented behavior. The master prompt remains the immutable source artifact. Requirements describe the intended product; status is tracked in `PROJECT_PROGRESS.md`.

## Product
MECHNOW is a roadside assistance and mechanic marketplace. Customers describe a vehicle problem and location, discover eligible mechanics, request help, approve an estimate, receive service, pay through an approved method and review the completed service. Mechanics apply, manage services and areas, receive jobs, progress work, submit estimates and view earnings. Administrators verify mechanics, operate the marketplace, resolve complaints and review audit history.

## Roles and access
| ID | Requirement |
|---|---|
| REQ-SEC-001 | Roles are CUSTOMER, MECHANIC and ADMIN; public registration cannot create ADMIN. |
| REQ-SEC-002 | Authentication, role authorization, ownership, suspension and verification are enforced on the server. |
| REQ-SEC-003 | Private documents, addresses, coordinates, payment secrets and unrelated records are not exposed. |
| REQ-SEC-004 | Mutating requests validate payloads, workflow state, actor and ownership. |

## Customer requirements
| ID | Requirement |
|---|---|
| REQ-CUS-001 | Register, verify email, sign in, reset password, sign out and manage a profile. |
| REQ-CUS-002 | Add, edit, view and remove owned vehicles with validated registration, make, model and type. |
| REQ-CUS-003 | Discover approved mechanics by service, vehicle compatibility, online state, area, rating and reliable distance. |
| REQ-CUS-004 | Select a location by address search, map pin or GPS; show a human-readable address while retaining coordinates internally. |
| REQ-CUS-005 | Create immediate or scheduled bookings with service, vehicle, problem and location. |
| REQ-CUS-006 | View owned booking details, timeline, actual timestamps, estimate, payment state and permitted location. |
| REQ-CUS-007 | Approve/reject eligible estimates with a reason and request permitted cancellation with a reason. |
| REQ-CUS-008 | Communicate with the assigned mechanic in the permitted booking window; messages persist and are authorized. |
| REQ-CUS-009 | Pay through the configured mock or opt-in provider, or request cash; amounts come from trusted server data. |
| REQ-CUS-010 | Submit one eligible review after verified completion/payment according to current rules. |
| REQ-CUS-011 | Receive persistent notifications and clear loading, empty, success and error states. |

## Mechanic requirements
| ID | Requirement |
|---|---|
| REQ-MEC-001 | Complete resumable onboarding for account, business, experience, services, vehicles, coverage and documents. |
| REQ-MEC-002 | Stay hidden from eligible discovery and unable to accept jobs until approved and online. |
| REQ-MEC-003 | Manage business profile, catalog, availability, area and location without overwriting valid values with blanks. |
| REQ-MEC-004 | Accept or reject assigned requests with race-safe server transitions. |
| REQ-MEC-005 | Progress jobs through the lifecycle and submit/revise aggregate estimates with history. |
| REQ-MEC-006 | View customer, vehicle and location data only at the permitted stage. |
| REQ-MEC-007 | Confirm eligible cash payments once with actor/timestamp and view persisted earnings. |
| REQ-MEC-008 | Receive notifications and booking-scoped messages with authorization and retry handling. |

## Admin requirements
| ID | Requirement |
|---|---|
| REQ-ADM-001 | Authenticate as an existing ADMIN and access protected operational routes. |
| REQ-ADM-002 | Review, approve, reject, request information, suspend and reactivate applications with reasons and audit history. |
| REQ-ADM-003 | Manage customers, mechanics, complaints, categories, bookings, reviews and reports with server checks. |
| REQ-ADM-004 | Keep verification documents behind authenticated, authorized access. |
| REQ-ADM-005 | Preserve actor, action, reason, target and timestamp for material decisions. |

## Booking and payment
The mandatory lifecycle is `REQUESTED → ACCEPTED → ON_THE_WAY → ARRIVED → ESTIMATE_PENDING → ESTIMATE_APPROVED → SERVICE_IN_PROGRESS → COMPLETED`. The server rejects skipped, stale, duplicate, unauthorized and concurrent transitions. Cancellation is controlled before execution. Estimates currently persist an aggregate integer and scope; itemized labor/parts/additional costs are planned. Payments must be idempotent, booking-linked, trusted and transactionally consistent with earnings. Mock is the development fallback; Razorpay is opt-in and incomplete until webhook, capture and recovery requirements are verified.

## Real-time and location
| ID | Requirement |
|---|---|
| REQ-RT-001 | Persistent notifications support read/unread state and polling fallback. |
| REQ-RT-002 | Configured sockets authenticate sessions and authorize rooms. |
| REQ-RT-003 | Chat and location are restricted to the customer and assigned mechanic. |
| REQ-RT-004 | GPS sharing requires permission, lifecycle limits, throttling and stale/error handling. |
| REQ-RT-005 | Public responses never expose exact private coordinates or documents. |

## Non-functional requirements
Responsive reference-informed UI, keyboard accessibility, labels and live feedback; server validation and rate limits; bounded queries and indexes; transactional writes and recovery; structured logs and health checks; environment-only secrets; backup/restore verification; modular monolith boundaries; documented provider fallbacks; desktop, tablet and mobile checks.

## Integrations and future scope
Code exists for Better Auth, SMTP/Resend-compatible mail, optional Turnstile/OTP, Nominatim, MapLibre, optional Socket.IO, mock payment and opt-in Razorpay. Operational status is in `PROJECT_PROGRESS.md`; code alone is not production evidence. Storage, FCM, OSRM, live payouts, refunds, deployment, advanced matching, analytics, fleets, subscriptions and native mobile clients remain planned or unverified.

## MVP acceptance
The MVP is accepted only when the complete customer-to-mechanic journey is verified with persistent data, server authorization, race-safe transitions, trusted mock payment, one eligible review, admin verification, responsive accessibility checks and reproducible evidence.


## Hybrid mechanic discovery (2026-12-24)

Used-Agent: Codex

Guests and customers can combine eligible MechNow mechanics with nearby public OSM businesses after selecting an address or GPS. Only registered profiles support booking. External listings must identify their source and offer directions and validated public contact options without implying verification, availability or ratings. Provider outages must preserve registered results.


## Google Places evaluation - 2026-12-24

Used-Agent: Codex

Google Places is an optional development-only search for nearby car repair businesses. Keep Google results off MapLibre, outside platform booking and distinct from registered mechanics and OSM. No automatic billing, key rotation, paid mode or production demo usage.
