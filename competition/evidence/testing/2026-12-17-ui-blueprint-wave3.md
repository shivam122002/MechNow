# Wave 3 portal checks · 17 December 2026

Paths below are relative to src. C, M and A refer to app/customer/[section]/page.tsx, app/mechanic/[section]/page.tsx and app/admin/[section]/page.tsx respectively. The shared header changes cover components/customer/Shell.tsx, components/admin/Shell.tsx and components/usePopover.ts.

| Task | Existing status | Files and implementation | Verification |
|---|---|---|---|
| CUST-01 | KPI links already present | C · Active filter destination and review padding | Active KPI link checked |
| CUST-05 | Read-only and retry existed | components/BookingChat.tsx, components/ServiceTimeline.tsx · Bounded polling and cancelled terminal step | 16 states and read-only cancelled conversation |
| CUST-06 | Feed showed pending jobs only | C, components/NotificationBell.tsx, components/customer/Action.tsx · Bell feed, pending actions, vehicle dialog, profile and help links | Bell parity, Escape without deletion, profile |
| MECH-02 | Dashboard unavailable, ledger totals capped | M, server/payments.ts · Window aggregates, dated customer references and outstanding completed job amounts | 101 synthetic transactions, ₹18,180 net in both views and ₹500 pending |
| MECH-03 | Missing page heading and one-click cash POST | M, components/mechanic/Jobs.tsx, components/mechanic/CashConfirmation.tsx · Empty queue vs search, explicit cash prompt | Completed H1 and prompt dismissal |
| MECH-04 | Basic profile, header linked to profile | M, shared headers, components/mechanic/Business.tsx, server/work.ts, server/work-handler.ts · Photo, verification, saved map, review grammar | Photo persistence with existing identity intact, workshop iframe position at 1280×800 |
| ADM-01 | Tablet labels hidden | components/admin/Table.tsx, components/admin/CopyId.tsx · Labelled cards, scrolling tables, sticky action, ID copy | Four admin directories at 375/768/1024/1280/1440 |
| ADM-02 | Download only | components/admin/Detail.tsx, components/admin/DocumentPreview.tsx · Authenticated image and PDF Blob preview | Preview elements, Escape, focus return and customer HTTP 403 |
| ADM-03 | Tables and identical rate colors | A, server/admin.ts, components/admin/Chart.tsx · SVG bars, keyboard tooltips, CSV, rolling periods and Active filter | 30-day report, chart and downloaded registration CSV header |
| ADM-04 | Generic confirmation | components/admin/Form.tsx, components/admin/Detail.tsx, components/admin/Table.tsx · Casing and explicit category deactivation warning | Cancel preserved active category |

## Reproduction and boundaries

- npm run build, npm run lint and npm run typecheck passed. npm test passed 56 tests across 10 files and skipped 8.
- node --env-file=.env.local scripts/check-public-profile.mjs passed the existing production Edge regression suite including protected links, GPS and pin fixtures, scheduling, status tabs, chat, retries and authorization. Updated the cancellation assertion to require the ninth terminal node.
- node --env-file=.env.local scripts/check-public-profile.mjs --wave3 launched localhost:3000 using scripts/check-portals.mjs and an isolated temporary PostgreSQL schema. Both runs removed their fixture schemas.
- Swept /, /customer/dashboard, /customer/find, /mechanic/dashboard, /admin/dashboard and /admin/bookings at 320, 375, 390, 430, 768, 1024, 1280, 1440 and 1920px. No document overflow or quick-navigation padding failures. Portal account menu bounds, Escape dismissal, mobile drawer bounds, outside dismissal on notifications, singular review text and verification header navigation passed. Initial SVG overflow and React hydration failures were corrected. Final run recorded no page errors or non-WebSocket console errors.
- Production output was moved to ignored node_modules/.mechnow-wave3-backup-* before rebuilds because Next cleanup previously failed on OneDrive reparse directories.
- Pending cash is gross value of eligible completed jobs, not a payout or assertion of payment method. Verification records have application-level decisions only, so document status indicates presence. Current approved coverage is independent of the selected historical date range.
- External map content was stubbed and WebSocket console messages excluded. Live provider quality, exhaustive WCAG contrast and focus checks, clipboard permissions, visual PDF fidelity and real cash processing are outside these automated results. No user accounts were modified.
