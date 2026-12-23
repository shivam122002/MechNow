# MechNow SEO strategy

## Pre-implementation audit · 2026-12-23 · Used-Agent: Codex

Source inspection covered package.json, Next configuration, App Router pages, root layout, public navigation, discovery, categories, profiles and auth guards.

| Area | Baseline |
| --- | --- |
| Metadata | One generic root title and description. All mechanic profiles share a second title. No explicit canonicals, social cards, JSON-LD, robots file, sitemap or Search Console token. |
| Indexing | Login, registration, recovery, maintenance and portal routes inherit indexable defaults. Server guards exist. Filter combinations duplicate directory content. Approved profiles can include synthetic QA records. |
| Public HTML | Home, directory and profile each have one page H1. Home and profile are server rendered. Discovery passes server results to an interactive client. No public blog, standalone about/contact, service or city pages. How it works is a homepage section. No reviewed translated public URLs. |
| Trust and links | Service cards link to query strings with unescaped values. Hardcoded testimonials, arrival and ranking claims lack evidence. No verified office or public contact address found. No obvious broken static header targets. Runtime links and streamed 404 status need checks. |
| Performance | System fonts and inline icons. No hero photograph or missing content image alt found on the three routes. Map is dynamically imported in the directory. Database reads and streaming may affect latency. No field measurements or bundle baseline available. |

Proposed content system if editorial ownership is established later: reviewed, versioned articles with author, publication and revision dates, unique slug, canonical and Article markup. Publish only reviewed originals. No blog routes or Article markup until articles exist.

## Publishing rules

- Set SEO_SITE_URL to the canonical public HTTPS origin on the running server. It falls back to BETTER_AUTH_URL and then localhost. Page metadata and robots resolve runtime values. Redirect alternate domains to this host at the deployment edge. Set SEO_NOINDEX=true on QA and staging. Vercel previews opt out automatically. Never expose the seeded QA database publicly.
- The root defaults to noindex. Only the home page, /faq, /services, unfiltered /find-mechanic, eligible /services/[slug], supplied /locations and reviewed /locations/[slug] opt in through src/lib/seo.ts. The directory canonical drops all queries. Filtered pages remain followable but noindex. Profile links remain usable but excluded pending editorial review. Auth, onboarding, recovery, dashboards, booking details, messages and APIs also receive X-Robots-Tag. Server guards remain authoritative.
- /robots.txt allows public assets and HTML so crawlers can see noindex. Internal APIs, admin, customer, mechanic bookings, legacy portal, dashboard and return-home paths are disallowed. Public authentication forms stay crawlable with noindex. /sitemap.xml reads active categories and local coverage at request time. Do not supply synthetic modification dates. How it works stays at /#how. No standalone About or Contact routes exist. Verify a support contact and business identity before adding contact details.
- Service guides match the active category and vehicle list. Filter links pass the existing service and type parameters. Availability must be checked at booking time. No review or LocalBusiness markup. Home emits Organization and WebSite. BreadcrumbList uses canonical destinations. Service identifies MechNow as broker. Service guides use India coverage. City discovery uses the reviewed city. Collection pages and the FAQ WebPage use canonical URLs. Native details elements keep answers in initial HTML. No FAQ rich result is assumed. Validate public deployments in Schema.org Validator and Google Rich Results Test.
- Review local access guidance and confirm ongoing supply before adding comma-separated city names to SEO_REVIEWED_CITIES. Supported editorial entries are Mumbai, Pune, Indore, Bhopal, Jaipur, Ahmedabad, Bengaluru and Hyderabad. Exact city matches need an approved online listing with matching services outside the mnqa seed namespace. Online status changes can remove pages temporarily. Monitor this before enabling cities. Never infer an office address from an individual listing.
- English India is the only public edition. Recipient translations do not create public URLs. Add reciprocal hreflang, self-canonicals and sitemap entries only after human review and publication of equivalent localized pages.

## Runtime publishing and performance

The homepage hero and five answers ship with the initial HTML. /faq contains all seven answers. /services links to active guides. City pages and service pages link back to their hubs. /locations returns 404 and is omitted from the sitemap when no city qualifies. Structured data describes marketplace services, never independent mechanics as owned branches.

Keep category and guide caching request-scoped so deactivation takes effect on the next request. The homepage now waits for the database instead of sending a loader first. Compare meaningful render time and TTFB together. The existing 1200 by 630 PNG weighs 46,733 bytes.

## Release and monitoring

Earlier baseline before the hub rollout, 2026-12-23. The build, lint, typecheck and three SEO tests passed. The existing suite reported 101 passes and nine skips. The smoke script validated ten sitemap URLs, unique titles and descriptions, canonical and social tags, JSON-LD structure and 97 direct internal link responses. It permits redirects. Guest dashboard requests streamed login redirects with HTTP 200 and noindex. Missing generic, service, city and mechanic paths returned 404. Edge found no horizontal overflow on ten pages at three widths.

| Edge width | Home LCP / TTFB (ms) | Directory LCP / TTFB (ms) |
| --- | --- | --- |
| 375 | 1828 / 34 | 1132 / 34 |
| 768 | 640 / 18 | 1100 / 22 |
| 1440 | 616 / 20 | 1200 / 23 |

Early layout shift sum was zero. Directory JS transfer after home was approximately 61 KB at 375px and 350 KB at 1440px. These are single local samples with shared cache and no network throttling. INP and real field results are unknown.

Run npm run typecheck, npm run lint, npm test and npm run build. With npm start running, use node scripts/check-seo.mjs on an isolated local instance. Optional SEO_BROWSER=msedge selects installed Edge. This reads publicly linked pages and may perform many database reads. Avoid load testing production. Record mobile and desktop field p75 targets of LCP <= 2.5 seconds, INP <= 200 ms and CLS <= 0.1. Browser timing samples are smoke checks only. Track TTFB and transferred JS by route.

1. Add the canonical domain in [Search Console](https://support.google.com/webmasters/answer/9008080), publish the DNS verification TXT value and verify ownership. Alternatively use a URL-prefix property with GOOGLE_SITE_VERIFICATION set to the HTML tag content token before rebuilding.
2. Check the live robots file and submit /sitemap.xml in [Sitemaps](https://support.google.com/webmasters/answer/7451001). Use [URL Inspection](https://support.google.com/webmasters/answer/9012289) on the home page, directory and service samples. Inspect rendered HTML, canonical selection and exclusions.
3. Days 1-30: establish a baseline for indexed pages, impressions, clicks, CTR, queries and mobile performance. Check exclusions weekly and investigate unexpected redirects or soft 404s.
4. Days 31-60: review search intent against guide copy, profile database latency and test the first genuinely covered city. Confirm support information before publishing.
5. Days 61-90: compare 28-day periods by device and landing page. Review service changes, broken links, indexing and field vitals. Prioritize original articles or reviewed translations only where demand and editorial capacity exist.

## Hub verification ? 2026-12-23 ? Used-Agent: Codex

Local npm start with SEO_SITE_URL=https://mehcnow.online at runtime passed scripts/check-seo.mjs. The 17 canonical pages included 13 guides, home, directory, FAQ and services. 105 internal link responses passed. Checked robots, sitemap, social image origin, server-rendered answers, JSON-LD and private headers. Missing pages returned 404 and access denied returned 403. QA Mumbai and Pune did not supply eligible non-seed rows. Positive supply was tested with a mocked projection only. Separate noindex mode suppressed sitemap entries and the robots sitemap reference.

No horizontal overflow at 375, 768 or 1440px. Local home LCP was 1468, 432 and 404 ms respectively. TTFB was 297, 257 and 259 ms respectively. Home and directory recorded zero early layout shift in this sample. No field performance claims.
