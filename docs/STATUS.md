# Project status

Last updated: 26 Dec 2026. Update this file at the end of every working session.

## FindSpace everywhere · 26 December 2026

- The repository is https://github.com/Tanzamul-Azad/FindSpace. The packages are `@findspace/*`, and the docs, the design skill (`findspace-design`), the server files, the API and what the browser stores use the new name. A half-filled listing draft kept in a browser under the old name does not carry over.
- Still under the old name, on purpose: the Google Cloud project (its id cannot change), the database and `bharaghor-local` folder of the local set-ups (renaming them would strand existing data), and the shared sample password. The product showcase pictures in `docs/design/` still show the old logo.
- Without a graphics card the 3D street held the landing page for up to 5.6 seconds, which failed the deck's browser test on main. The photo now stands in there. Browsers do not always admit that they draw in software, so the name of the renderer is read too (`graphics.ts`); the test failed 3 times in 3 with GitHub's kind of browser and then passed 4 in 4. With a graphics card nothing changes.
- The logo is now a vector (`public/icons/findspace.svg` and `findspace-inverse.svg`, drawn from the same artwork) in place of the PNGs, so it stays sharp at every size. A broken corner in its p is mended. It is 128 px wide in the desktop header (was 155) and 114 px on a 390 px phone (was 136), with its lettering centred on the links. Below about 100 px, in message samples and footer columns, the name is plain text.
- Open: the landing page says listing is free, while Terms, Help, the listing form, the assistant and ADR 0019 still say ৳299 once.

## FindSpace branding · 26 December 2026

- The dark-background wordmark uses Royal Blue (#649DFF) for Space. The roof, blue window and light-background artwork retain their original colours.
- The full 12A.3 wordmark with the 12A.2 roof uses transparent 1936 × 576 PNGs in both languages. The entire logo switches with the header background. The floating bar applies one uniform blur, with no local effect behind the building.
- The logo scales from 106 to 155 px across header widths. The home link centres the lettering against the navigation, accounting for the roof and the different Bengali and English text metrics. Inline logos align to the text baseline.
- Site metadata, platform icons and localized text use FindSpace. The square icons contain the complete name, which is small at tab size.

## Landing deck, pricing and sponsorship · 26 December 2026

- The desktop rental deck keeps the first card visible on approach. One gesture plays a reversible rise and fan. The two phases no longer write the same transforms at once. The animation follows scroll speed and catches up as the deck leaves the viewport. Compact layouts retain native scrolling.
- The home and listing entry pages show free standard listings. Optional single-listing Boost is presented with proposed 3-day and 7-day rates pending checkout and delivery. The legacy fee references in Terms, Help and the assistant still need policy alignment before launch.
- The branded advertising page collects contact details, target area, optional budget and proposal. Staff receive a question with a reference. Set ADVERTISING_INBOX, EMAIL_URL (SMTP) and DEFAULT_FROM_EMAIL on the API to forward a copy with the applicant as Reply-To. Without delivery settings the proposal stays in the staff queue.

## Adaptive landing mark and phone video · 26 December 2026

- The floating header uses the rendered backdrop under the building to adapt its ink across moving frames, still pictures and CSS backgrounds. The blue panes and roof tip come from the original PNG. The static white mark on navy remains available when compositing is unavailable or reduced transparency is requested.
- Portrait and landscape clips now follow the same media query as their still images after rotation. Short phones have room for the search controls above the fixed tabs.
- Tested the landing in English and Bangla at 320, 360, 390, 430, 768, 1024 and 1440 px in Chrome and WebKit. Checked a changing video stream, the WebKit fallback and the production preview in Chrome mobile emulation through two rotations. Header axe checks, lint, production build with TypeScript and 90 web unit tests passed. No physical handset test.

## FindSpace roof wordmark · 26 December 2026

- Applied option 03 to the shared wordmark, with a blue roof over Find and blue lettering for Space. The version for dark surfaces uses white and light blue. The monochrome To-Let board keeps both words and the roof black. Sign-in and About headings use the lettering without repeating the building icon.
- Checked the bilingual header and sign-in layout in WebKit from 320 to 1440 px, including long account names. Verified both print colours, the assistant panel, app promotion, footer and message examples. Header and branding checks in axe passed in both languages. TypeScript, ESLint and 90 web unit tests passed.

## FindSpace branding · 26 December 2026

- English and Bangla pages, sign-in messages, assistant, To-Let boards, printed material and install icons use FindSpace. The supplied transparent building mark adapts to dark headers.
- Verified the header and sign-in views in both languages at 320, 360, 390, 768, 1024 and 1440 px. Tested the account header with a long sample name. Brand checks in axe passed on both languages. Web lint, TypeScript, web and translation unit tests and 89 focused API tests passed. Lighthouse on the local development homepage measured accessibility 100, performance 46 and CLS 0. Production performance remains unmeasured.

## Draft photo isolation · 26 December 2026

- PR 3 merged to main at 7643571. Its ARM job verified a sample base backup, recovered the expected write at a named WAL point and extracted synthetic media in an isolated container. A clean-host recovery with the actual encrypted archive remains a launch check.
- A browser retry exposed an outdated expectation for IndexedDB. Reloading a local draft keeps its photos. Pending uploads now follow the account place after creation, and a parked draft cannot supply photos to a different listing. Old unscoped uploads are excluded from automatic reuse. Confirmed logout clears local drafts and pending uploads. A failed logout preserves them.

## Consent, payments and recovery · 26 December 2026

- The release branch includes the [audit changes](AUDIT_IMPLEMENTATION.md), the Windows launcher, bilingual representative approval and withdrawal, an optional hosted checkout with receipts and refund reconciliation, and three further migrations. [ADR 0022](adr/0022-owner-approval-and-fees.md) records the limits. SMS and collection remain off in production.
- Local verification passed for 358 Django tests, 100 web and translation tests, 174 Chrome tests (20 conditional skips) and 200 responsive route snapshots in English and Bangla. A clean PostGIS database applied all seven migrations. The owner approval and withdrawal journey passed on phone and desktop.
- [PR 3](https://github.com/Tanzamul-Azad/FindSpace/pull/3) caught a production-only worker failure. The Redis transport needs packaging even in a no-dev install. It is now a direct runtime dependency at the already locked version.
- The [runbook](runbooks/release.md) covers the opt-in public readiness workflow, the worker and backup probe, and the isolated recovery rehearsal in ARM CI. Live monitoring, off-host access, rollback and accepted provider tests still require a real environment. No deployment is requested.

## Release fixes · 26 December 2026

- [Implementation and open work](AUDIT_IMPLEMENTATION.md) maps the 41 audit items to changes, measurements and launch gates. The local branch is `fix/release-audit` based on main `0244acd`. At this checkpoint no push or deployment had taken place. Main now requires a PR and all three current CI checks even for admins.
- The landing area list and map stream within Suspense. Both languages returned 200 on the running dev server without a blocking-route error. Search distinguishes today, the next seven days and later. Dates, travel provenance, private search, session handling, review, messaging, alerts and the pilot dashboard changed.
- Four migrations and a projection rebuild ran locally after backup. One legacy approval lacks a declaration and is hidden until fresh review. Owner-only pilot, live SMS disabled, no checkout and no external live AI. [ADR 0021](adr/0021-release-guards.md) records the constraints.
- Verification passed for 354 API tests, 100 web and translation tests, lint, types, schema, migration drift, 83 generated pages, 172 Chrome journeys with 20 conditional skips and 200 responsive snapshots. A synthetic database restore passed. Compose configuration and shell syntax passed. Production containers, provider delivery, remote recovery, external monitors and rollback remain unverified. See the [runbook](runbooks/release.md).

## Release audit · 26 December 2026

- [Audit, evidence and pilot plan](AUDIT_2026-12-26.md) covers 41 findings and gaps. Keep the sample preview until six release gates close. They cover future dates counted as vacant today, missing authority and visit requirements, checks surviving material edits, false sign-out confirmation, delivery and account setup, and independent recovery. No product fixes were applied during the audit.
- PR #2 merged during review. GitHub main at `0244acd` has the same tree as the local tests on `0368e19`. [Main CI](https://github.com/Tanzamul-Azad/FindSpace/actions/runs/51842906551) passed Web, API and production-container smoke checks on ARM. A real deployment and external providers remain unverified.
- Local checks passed for lint, types, migrations, schema, 331 API tests, 90 web tests, 10 i18n tests and the production build. Chrome passed 170 journeys with 20 conditional skips. A separate signed-out matrix covered 25 routes in both languages at four widths. A synthetic PostgreSQL dump restored into an empty local database.
- [Product showcase](design/product-showcase.md) includes a Bangla mobile campaign and a desktop and mobile presentation, each as a 1280 × 720 thumbnail and a 1920 × 1080 master. Screens show sample data.

## Where we are

- **Planning:** `MASTER_PLAN.md` v1 done. Design direction v0.2 (the palette is locked in ADR 0007).
- **Landing page:** prototype `prototype/v4-blend.html` is the agreed direction:
  - a category catalogue with distinct room covers, prices and links to filtered results
  - "Behind one of these windows" chapter with a living photo
  - area map
  - realistic 3D "How we check" street (Poly Haven CC0 textures)
  - FAQ and footer
  - the built page has moved on from it: see [design/pages/landing.md](design/pages/landing.md)
- **Product code (`apps/web`, Next.js 16 with Cache Components, Tailwind 4):** every public page is built and linked, in bn and en:
  - **Landing** `/[lang]` (`/` → `/en`): a port of the prototype with GSAP, Lenis, three.js and MapLibre, loaded after first paint and fully undone on unmount; deck cards and area counts come from the search API.
  - **Search** `/search`, **Listing detail** `/listing/[id]`, **Lister flow** `/list` → `/list/place` → `/list/cost` → `/list/review` → `/list/done` (draft kept in the browser), **Sign in and sign up** `/signin` (see below), **Trust and safety**, **About**, **Help**, a localized 404 and error pages.
  - **Saved places** `/[lang]/me/saved` and **Compare** `/[lang]/me/saved/compare` use the signed-in account’s saved IDs.
  - Shared header and footer, view transitions between pages (`nav-forward` / `nav-back`).
  - A crawl from both landings followed every internal link (300 pages, 623 `#anchor` links): no 404s, no missing anchors.
  - Shared packages: `packages/ui` (tokens, chips, buttons, fields, choice cards, code input, dialog, menu, toasts, error summary), `packages/i18n` (bn/en messages and formatters, tested), `packages/contracts` (Zod shapes and prices).
  - **Every page reads the Django API (14 Dec 2026):** search, listing detail and nearby places, landing deck and area counts, help's report form, saved places and comparison, sign-in, saved hearts and alerts. The MSW mock API is gone. The owner workspace shows the signed-in lister's own places from `/v1/me/places` (sign-in prompt when signed out); confirm, rented and reopen go to the API with the version read, and a stale one shows the latest. Staff approve or send back submitted places in Django Admin (ADR 0005). The reviewer page in Next.js stays a development-only preview over sample places. The data is the synthetic sample set, and the pages say so.
- **Sign in and sign up (page 1 of PAGES_PLAN Phase A, 11 Dec 2026):** one route, `/[lang]/signin?step=…&next=…`.
  - Ways in: mobile number with a 6-digit SMS code, Google, email with a code, email with a password.
  - Sign-up for new accounts: "About you" (name, what they are here for, gender with the reason it is asked, occupation and institution, 18+, terms) and, for people looking, "What are you looking for" (types, areas, total budget, move-in, alerts; skippable). It then opens their first search, or returns to `next`.
  - Every state: field errors, an error summary, wrong code with tries left, expired code, lock and rate-limit countdowns, provider cancelled or failed, offline, server down with a reference, "Didn't get the code?" dialog, toasts, and an account menu in the header with sign-out.
  - The API boundary (`apps/web/src/lib/api.ts`, `features/auth/auth-api.ts`) has its final shape: problem+json codes, Idempotency-Key, CSRF header. Since 14 Dec 2026 it talks to the Django identity module (below).
  - Tests: Vitest unit tests (`pnpm --filter @findspace/web test`) and Playwright journeys with axe at desktop and phone sizes (`pnpm --filter @findspace/web e2e`), all passing. They include a slow-network journey (typing and tapping Continue before the scripts arrive keeps the number and sends it) and Back/Forward between steps.
  - The page is static: the step is read from the address in the browser, so the first HTML is the real phone form. Later steps, the API client and Zod load on demand and are fetched in the background while the person types.
  - Measured on the production build (11 Dec 2026), initial JS gzip, `noModule` polyfills excluded: landing 146 KB, sign-in 165, help 153, about 159, safety 153, listing 160, search 167, list 167 (budget 170). Sign-in on a throttled phone (4G, CPU ×4): LCP 1.0–1.2 s, CLS under 0.01. To stay under budget, shared code avoids the `@findspace/contracts` root (Zod), the account menu loads only when signed in, and Sonner loads when idle.
- **Search results (page 2 of PAGES_PLAN Phase A, 11 Dec 2026):** `/[lang]/search`.
  - A tinted results band (count, freshness, sample notice, "Alert me about new places like these"), pages of 20 with a real "Show 20 more" link (`?shown=40`; focus moves to the first new card and the count is read out), and an end-of-list block with the best filter to drop.
  - A budget search leaves out places whose total is only a lower bound and says how many ("9 more places might fit… Show them", `?unknown=1`). Each card says why it matches ("৳1,000 under your budget"), never claiming a place with an unknown cost is within budget.
  - Save hearts: instant, rolled back if the server refuses, "Removed" with Undo, safe against a tap before the saved list has loaded. Signed out, a heart or the alert button opens "Sign in to save places" and the action finishes after sign-in (`?save=<id>`, `?alert=1`).
  - Alerts: channels the account has (SMS, email), instant or daily; the band then shows "Alert on · Once a day, by SMS".
  - Saves and alerts are stored by the API (`/v1/me/saved`, `/v1/me/alerts`). 48 more seeded sample listings (deterministic, reusing the curated photos) so paging can be seen.
  - Phone pass: compact band and cards, full-width actions; dialog actions stay pinned to the bottom of tall sheets. The phone filter sheet now loads on first open.
  - Tests: Vitest for fixtures, matching, paging, sentences, why-it-matches and saving; Playwright with axe for paging, unknown costs, save and Undo, sign-in return, alerts and the phone sheet, at desktop and phone sizes. All pass.
  - Production build: search initial JS 168.6 KB gzip (budget 170). Throttled phone (4G, CPU ×4): LCP 1.8 s (en and bn), CLS ≤ 0.004. Card photos are AVIF at quality 60 and only the first is high priority.
- **Web launch basics (13 Dec 2026):** favicon (`favicon.ico`, SVG icon), Apple touch icon and an install manifest with normal and maskable icons, all from one house mark in the brand navy and maroon. The landing's LCP is 2.0 s on a throttled phone (en and bn), now that the hero poster is a local image.
- **CI (13 Dec 2026):** `.github/workflows/ci.yml` runs on every pull request and on `main`:
  - web: lint, typecheck, unit tests, then a production build against the Django API with the sample data and every Playwright journey, signing in through the API with the development test code;
  - API: ruff, mypy `--strict`, missing-migration check, OpenAPI validation and pytest, in the same Docker image as local development.
- **Backend (`apps/api`, 13 Dec 2026):** Django 5.2 LTS + DRF on PostGIS, run with `docker compose -f infra/docker/compose.yaml up` (API on http://localhost:8000). See `apps/api/README.md`.
  - Shared: settings per environment from environment variables, RFC 9457 problem+json errors with the codes the web already handles (404, 405, validation fields, 429 `retryAfter`, 500 with a reference and no internals), `/v1/health`, in-process domain events, OpenAPI at `/schema/`, Django Admin at `/admin/`.
  - Modules built: `geo` (Dhaka's 21 areas and their blocks, `GET /v1/areas`), `inventory` (listings with independent review and availability states, photos, a private exact location that never leaves the module), `verification` (dated checks for evidence chips), `discovery` (the `discoverable_units` projection and `GET /v1/listings`).
  - Search reads only the projection, which holds allowlisted fields of approved, available, photographed places and is rewritten in the same transaction as each change. A place leaves search when its last confirmation is older than 14 days (`LISTING_CONFIRM_WINDOW_DAYS`, interim until the availability module).
  - Filters, budget lower bounds (`hiddenByUnknown`), sorting and paging behave exactly like the web's fixture search: with the sample data both give 57 places, and 23 plus 9 hidden for a ৳7,000 budget.
  - Sample data: `python manage.py seed_sample` loads `apps/api/seed/sample-listings.json`, the only copy of the sample places. It refuses to run with `DEBUG` off unless told.
  - **Search is connected (14 Dec 2026):** the web's search page reads `GET /v1/listings` (the open pages), `/v1/listings/summary` (map markers, the oldest confirmation, the best filter to drop) and `/v1/listings/count` (the phone sheet's live count) from the Next server (`API_URL`, `apps/web/src/lib/server-api.ts`). Next proxies `/api` to Django for the browser. If the API is down, the page shows the localized "The list did not load" error with Try again. The fixture search in the web is gone; the API is the one implementation.
  - **Accounts, lists and reports (14 Dec 2026):**
    - `identity`: accounts beside Django's user, 6-digit codes by SMS or email (stored as a keyed hash; 5 minutes, 5 tries then a lock, one resend a minute, 5 an hour), email and password, sessions, profile and preferences. Google sign-in (ADR 0014); Facebook is left out until there are business papers.
    - `notifications`: SMS and email in bn or en with a delivery log that keeps no message text. SMS needs a gateway; development logs codes to the console and accepts `123456` (refused with `DEBUG` off).
    - `discovery`: listing detail (`/v1/listings/{id}`, `/details`), saved places, alerts and the `send_alerts` job. `trust`: reports with a reference, decided in Django Admin.
    - Every write takes an `Idempotency-Key` (stored 24 h, replayed on repeat) and the CSRF token; signed-out calls get 401.
  - **Security, staff and scale (14 Dec 2026, ADR 0011):** Argon2 passwords with a per-account lock after 10 wrong tries; a security log (network prefix only); Reviewer and Support roles with a report queue API (`/v1/staff/reports`) and account suspension in Django Admin; `DELETE /v1/me`; Redis for the shared cache, sessions and rate limits; Celery worker and beat for SMS, email, alerts and nightly clean-up; public search answers cached in Redis and by CDNs and invalidated on every change; an optional read replica for search; a statement timeout and `__Host-` cookies in production. The web sends security headers on every page and has `robots.txt` and a sitemap read from the API.
  - **Sample people:** 12 renters, 32 listers, 3 staff and 4 reports with every field filled, all synthetic Bangladeshi names (see `apps/api/README.md`).
  - Checks: 55 pytest tests, ruff, mypy `--strict`, `makemigrations --check`, `spectacular --validate --fail-on-warn` and `check --deploy` all pass.

- **Visual uplift (11 Dec 2026):**
  - English is the default language (ADR 0006).
  - The canvas is warm off-white.
  - Content pages (about, safety, help, list intro, sign-in, 404) have blended hero panels, our own Dhaka street drawing, working-component art, scroll reveals and a midnight footer.
  - Phones have a bottom tab bar below 1024 px.
  - The "never dull" rule is in the design skill §2b.

## Frontend review, 12 Dec 2026

- The landing search now submits real category, area, audience and budget controls, including before hydration. The hero uses local versions of the approved Dhaka poster (33,518 bytes for the portrait), a nonblocking phone progress bar and the existing video. A slow font provider no longer holds up the first paint. Save-Data and reduced motion use the static deck. The 3D chapter loads on approach.
- Search cards carry the results filters and open count into detail. Sign-in preserves the search query and language switches preserve the pending save or alert. The gallery has keyboard and phone arrow controls. Sample listings explain contact availability and link to costs. Shared metadata discloses lower bounds and availability uses the Dhaka calendar date.
- The lister steps use one tinted progress panel and a cost receipt shared with the final screen. Failed validation focuses the field. Browsers without Map.groupBy can use the place step. A failed storage write keeps the draft in memory and explains what reloading will lose. Finishing a draft does not book a visit.
- Reviewed 13 public route examples, including a sample listing and a missing page, in both languages at 390, 768, 1024 and 1440 px. No document-level horizontal overflow was measured. The hero search button fit on the first screen at each width. Axe findings fixed in this pass included keyboard access to scrollable galleries, the About receipt markup and the landing footer wordmark.
- Local production build, cold Chrome contexts at 390 × 844, CPU ×4, 150 ms latency and 1.6 Mbps down: English landing LCP 1.50–1.62 s, Bangla 1.76–2.26 s (two runs each), CLS below 0.026. External media and fonts were network-restricted in this lab. Initial HTML-linked scripts, gzip excluding noModule polyfills: landing 146.7 KiB, search 168.9, detail 163.0, sign-in 166.2, list intro 168.2, lister steps and completion 162.9. Field measurements on a real Android phone are still outstanding.
- Production build, lint and workspace type checks passed. Web unit/component tests: 43 passed. Shared formatting tests: 8 passed. Playwright: 46 passed, with two phone-specific cases skipped in the desktop project and passed in the phone project. The new journeys cover search submission, a stalled loader, Save-Data, storage failure, bilingual return navigation, gallery controls, price metadata and the example receipt.
- Two-place comparison and a local photography shot list are recorded as proposals in [the inspiration notes](design/INSPIRATION_NOTES.md).

## Saved places, comparison and photography, 12 Dec 2026

- [Saved places](design/pages/saved.md) is reachable from the header, mobile tabs and footers. Sign-in returns to the same location. The list supports Undo, three sort orders, pages of 20, an empty state and recovery from a stale pair. Saved IDs come from the mock account, with public details resolved from the sample catalogue. No real availability, price history or cross-device sync is available yet.
- Two places stay side by side on phones. The comparison aligns monthly and move-in cost, last confirmation, availability, travel to each destination, rent breakdown, advance, room facts and dated checks. The pair, sorting and open count survive language changes, refresh and returning from a listing. Search, detail, saved, comparison and the lister receipt now mark incomplete move-in prices as lower bounds.
- The gallery includes save and a photo caption, with quick links to costs, checks and area below the summary. If an image fails, try the small card version once and keep the frame if that fails too. The [photo guide](design/pages/lister-flow.md) is on the intro and inside step one. It covers the actual unit and privacy. Upload is still pending.
- Production build (161 pages), TypeScript and lint passed. Initial HTML-linked scripts in KiB gzip, excluding noModule polyfills, measured 146.9 on the landing, 169.97 on search, 164.4 on detail, 169.84 on the list intro and 157.3 on both saved routes. Search and the lister intro have little room under the current budget.
- Checked saved, comparison and the photo guide in desktop Chrome at 360, 390, 768, 1024 and 1440 px in both locales. No document overflow was measured. Matching the comparison image sizes to the available card rendition fixed a failed resize on desktop. Remote image access is still limited here.
- Web tests passed (44), as did eight shared formatter tests. The full Playwright run passed 60 journeys with two phone-only cases skipped on desktop. Coverage includes shortlist pagination and keyboard focus, removal and Undo, invalid selections, lower bounds, sign-in, language changes, a missing photo, the photo guide and axe checks.

## Existing frontend journeys, 12 Dec 2026

- Phone navigation and the language switch now include the landing. Changing language carries the hero choices. With JS disabled the new language still opens, though its static form displays defaults. Search accepts an audience and an inclusive Dhaka move-in date, including in the phone count and alerts. Map labels carry lower bounds even for a single place. Failed maps offer retry and block links.
- Detail has a full-screen gallery with swipe and keyboard navigation, clean public links, copy and device sharing, and an optional block map. Help receives the listing ID and supports a demo report with offline retry. The mock receipt is local. Sign-in shows demo notes in place. Real policies, moderation, verification, contact and publishing remain open.
- The existing three lister screens cover rules, facilities, costs, local photos, authority and contact choices. Drafts resume at the current step. Only the fields persist after reload. Photo previews stay in tab memory. An incomplete review links to corrections. Page errors show connectivity, retry, home and any diagnostic reference.
- Local CSS adapts [three Transitions.dev references](design/INSPIRATION_NOTES.md) for menus, dialogs, counts, receipts and saved selections. Reduced motion skips this feedback.
- Verified the production build, ESLint, TypeScript (web, contracts and i18n), 48 web tests, 8 format tests and 73 browser journeys with axe checks. Three phone-only tests skipped desktop. No horizontal page overflow in 100 checks across ten pages, both locales and widths 360, 390, 768, 1024 and 1440. Mocked the Web Share callback. A real device share sheet remains unchecked.

## Building, motion and listing presentation, 12 Dec 2026

- The [landing](design/pages/landing.md) keeps its four scroll beats. The hinge opens on a furnished cutaway with a bed, fabric, curtains, desk, lamp and shelves. Balcony plants, window reveals and roof fittings add depth. Locally generated plaster and road surfaces prevent black meshes when the external scans fail. Camera zoom uses a distance ratio. Captions now share the camera timeline. Reversing the scroll restores the previous step.
- Batched geometry inside each moving group. In a local desktop cutaway check, renderer geometry count fell from 371 to 153. Cached mobile label dimensions avoid per-frame layout reads. Reduced motion and Save-Data skip the scene. Tested the chapter with blocked surface downloads and forward and reverse scroll in Chrome. Check frame pacing on real Android hardware and with live external media before launch.
- Search results use photo-led rows with a divider, dates in the text flow and separate totals. Five distinct room photos lead the deck. The existing Unsplash stock library is for sample listings only. Profile thumbnails are optional and first-party. The samples have no portraits, so they use initials. Keep real on-site photography and consented account images for production.
- Sign-in, sign-up and content pages use shorter title and lead entrances, a lighter layout and existing type families. Bangla headings keep their words intact and English sign-in uses the brand serif for emphasis.
- Final verification passed for the production build, web lint, web/contracts/i18n type checks, 50 web unit tests, 8 formatter tests and 75 Playwright browser tests with selected axe checks. Three phone-only cases skipped desktop. No page-level horizontal overflow across 13 routes in bn/en at 360, 390, 768, 1024 and 1440 px. HTML-linked initial scripts in KiB gzip, excluding noModule polyfills, measured 164.17 on landing, 169.66 on search, 169.09 on listing detail, 167.89 on sign-in, 161.60 on list intro and 167.17 on the wizard. Keep an eye on the small remaining search and detail budgets.

## Catalogue and gallery review · 12 December 2026

- The approved homepage update keeps the aerial hero and building chapter. The wide-screen catalogue uses the original card stack and fan entrance, with a swipe row on smaller screens. The mixed row represents flat, room, seat and mess, shows monthly and move-in costs and avoids duplicate covers. Category selection carries through to search.
- Desktop listing details open with a lead image and up to four other views beside the cost panel. Selecting any photo opens that image in the full-screen viewer. Phone browsing keeps swipe, arrow and keyboard navigation. The phone map trigger sits with alerts so it cannot cover prices.
- Eleven existing Unsplash sample renditions are served locally from `apps/web/public/sample/`. The fixtures still have six different covers across 57 places. A real flat needs a wide interior cover and distinct photographs of its own rooms. Keep demo labels until live inventory and on-site photos are available.
- Saved and Compare work. Aligning saved-place costs with search is still open. See the later workspace update for the lister dashboard and enquiries.
- Web lint, TypeScript, the production build (161 static outputs), 51 unit tests and 79 browser tests passed. Three phone-only cases skipped desktop. Checked landing, flat search and sample s-108 in bn and en at 390, 768, 1024 and 1440 px. No page overflow. Normal-motion clicks also checked at 390 and 1440. HTML-linked initial scripts, gzip KiB excluding noModule, measured 165.79 for landing, 169.67 for search and 169.50 for detail. Physical Android and live media performance remain unverified.

## Landing follow-up · 12 December 2026

- Restored the tall hero, framed cards with dated checks and the staggered entry. On wide, tall screens the first cover appears on approach, then the cards pile up and fan out over a shorter scroll. Phone-sized screens keep a swipe row. Category links, filtered results, the property gallery and map fixes remain in place.
- Replaced the repeated marketing photo wall with a bilingual feedback section and removed the outdated coming-soon footer. Visitors can keep, edit, copy or delete a private draft in the current browser. This is not a submission service. The founder will supply consented reviews later.
- The follow-up passed lint, TypeScript, production build (161 outputs), 51 unit tests and 19 focused Playwright cases (one desktop-only case skipped on phone). The landing scripts totalled 166.81 KiB gzip by the previous measurement. Checked both languages at 390, 768, 1024 and 1440 px, desktop motion at 1100, 1366 and 1440 px, plus the blocked-storage state and a mocked clipboard.

## Public pages and workspace previews · 12 December 2026

- About now pairs a monthly bill with an existing room photograph and links to area searches. Safety walks through a dated example. Help has working topic links, searchable answers, keyboard disclosures and the existing report form. The listing intro keeps draft resume, a photo guide and a link to the owner dashboard. Detail keeps its gallery and cost panel with direct links to checks and location.
- The bilingual owner preview at `/[lang]/host` is reachable from List, the account menu and the footer. Sample units have state filters, dated checks, reconfirmation, rent and reopen actions, undo and sample enquiries. It uses a 48-hour example window at page load. The existing device draft opens in the listing wizard.
- `/[lang]/admin` is a development-only review prototype with a searchable queue, reports, phone drill-down, full-frame evidence photos, decision reasons and history. Owner permission gates sample approvals. No private records, staff login, server mutations or uploads. Production returns 404 for this preview in both languages. Actual review remains in Django Admin per ADR 0005.
- Both workspaces use separate browser storage for the demo. Actions do not change public search, publish listings, send enquiries or process real reports. Blocked writes fall back to temporary state. References and scope are in [workspaces](design/pages/workspaces.md).
- Verification passed for web lint, web/contracts/i18n type checks, production build (167 outputs), 51 web unit tests, 8 formatter tests and 90 Playwright tests with 4 device-specific skips. Checked seven routes in both languages at 390, 768, 1024 and 1440 px plus a 360 px Bengali pass with axe. No page overflow or WCAG 2.1 A/AA axe findings on those 360 px views. Production HTML-linked initial scripts in KiB gzip excluding noModule measured 160.15 About, 154.64 Safety, 159.04 Help, 161.60 List, 168.77 listing detail and 166.52 Host. Physical device checks remain open.

## Review fixes · 13 December 2026

- The landing search starts neutral: any budget and anyone. It used to send a first search as "Women only, up to ৳7,000" because the prototype's display values had become real defaults. Its hidden legend now asks the renter "What are you looking for?" instead of the lister's question.
- Bangla times name the part of the day before the time ("রাত ১১:৪৯", "সকাল ৮:০০") instead of "PM". This applies to the hero clock and the gate times on listing details (`formatDhakaTime` and `formatClock` in `packages/i18n`).
- Two map tests failed because the mock API's service worker fetched the map host itself, so Playwright never blocked it. These tests now run with service workers blocked. A new test covers tiles that never arrive. The map component itself was already correct.
- Lint, type checks, the production build (167 outputs), 51 web and 9 formatter unit tests passed. The full Playwright run passed 90 tests with 4 device-specific skips, and the two new map cases passed on desktop and phone. Checked the landing in bn and en, and search, detail and host at desktop size and at 375 px, in the production build.

## White page, voices and dashboards · 13 December 2026

**Founder review:**

- the search filters were scattered and looked the same;
- the app pages were beige, while the brand is maroon, navy and white;
- different kinds of information sat as plain text on one ground.

**Palette (ADR 0007)**

- The page is now white everywhere, as on the landing. The tints are cooler.
- Each kind of information sits on its own ground: tint, midnight panel or bordered card.

**Search filters**, in three levels:

1. Type tabs, with sort apart on the right.
2. A search bar (Area | Budget | Who can stay) and one Filters drawer, which is a bottom sheet on phones.
3. Applied filters as removable chips, with "Clear all".

**Landing voices**

- The private feedback form became a story section on a midnight panel.
- Each story has a photo of the place, the quote, the person's initial and a dated "Moved in" chip.
- Production renders it only once real, permitted quotes are added to `publishedVoices`; until then it shows nothing. Development shows labelled samples. A unit test guards this.

**Owner dashboard**

- KPI tiles: showing (mint), needs your answer (blush), open questions (sky) and monthly totals on show (midnight).
- An overdue card, a segmented filter, and unit cards with a status chip and a 48-hour freshness bar.
- At xl, a side panel with the latest questions and the checks per place.

**Reviewer desk**

- KPI tiles: queue (sky), reports (blush), decided (mint) and missing owner permission (amber).
- Queue cards with a status chip, evidence on a white card and the decision on a sky panel.

**Phone pass** (phone-expert subagent)

- Compact 2×2 KPI tiles, with workspace tabs as a bottom bar.
- A scrolling segmented filter and a small urgent card.
- Removable filter chips on phones.
- Shorter voices cards at 360 wide.

**Checks**

- lint, typecheck and unit tests (web 53, i18n 10) pass.
- Playwright: 93 passed, 5 skipped (device-only tests).
- The production build passes, 167 pages.
- Initial JS (gzip): landing 166.8 KB, search 169.4 KB, listing 168.3 KB, host 169.3 KB, list 161.1 KB. All are within 170 KB, but search and host are close.
- Looked at 390 and 1440 in en and bn; the subagent checked 360, 390 and 768.
- Not run: Lighthouse, and a 1024 visual pass.
- The landing owner step cards scroll sideways at 390 and 768 with no edge cue; this is not addressed yet.

## Clean-up against "AI-generic", 14 December 2026

Founder review: the site read as AI-made (italic accent words, highlight boxes, pills, the same drawing everywhere, pale small text, three pricing card styles). Audit and decisions: [design/AUDIT_2026-12-14.md](design/AUDIT_2026-12-14.md).

**Decided:** keep the cinematic landing, remove the repeated tricks; motto "দালাল ছাড়া, ঝামেলা ছাড়া" / "No broker. No runaround."; General Sans self-hosted.

**Done**

- Type and grounds: General Sans served from `apps/web/src/fonts` (no font CDN); the page canvas is off-white (`#f6f7f9`) with white bands and white hairline cards on it; muted text is darker; `text-xs`/`text-sm` are larger.
- No more serif-italic or highlight-box words in headings (`emph.tsx` and `marked.tsx` removed). The serif stays in the wordmark and the hero motto's second line.
- Landing:
  - hero is the motto, without the rotating word;
  - one card style (edge-to-edge photo, hairline) and one freshness badge, with check chips always visible;
  - pricing is one joined three-column block plus "Every plan includes";
  - a new phone section shows the freshest real place in a CSS phone frame and says plainly there is no app to install;
  - FAQ is a plain list with no topic filter;
  - the final call to action is centred on a faint grid;
  - the footer is slim, with no giant wordmark and no trust-icon row;
  - no "01 / 04" counters;
  - sections are closer together.
- Content pages:
  - sign-in shows a Dhaka photo instead of the drawing;
  - the safety hero card is the check card alone, and its closing band uses the photo;
  - About has "Who's behind FindSpace", written only from what the product does (no names, team size or story invented).
- One white footer on every page.
- Terms of use at `/terms` (bn and en): a short summary, then 13 plain-language sections with a contents list. It is marked as the pilot version and needs a lawyer's review before public launch. The sign-in page links to it, opening in a new tab so typed details are kept; the privacy notes stay a dialog.
- Headings: no italic anywhere. A two-sentence heading sets its second sentence in a lighter tone of the same upright face (`features/landing/two-tone.tsx`). On phones each sentence takes its own line.
- Hero caption: no box. A thin left rule, "Rampura, Dhaka" with the live Dhaka time, how many places are vacant and when the freshest was last confirmed (polled every minute while the tab is visible). "Use my location" is opt-in: the browser asks first, the position is matched to a rough Dhaka neighbourhood table (`features/landing/dhaka-places.ts`) in the browser and never sent to the server, and the caption shows "Near New Market" and the distance to the nearest pilot area. A visitor who has already allowed location sees it straight away. `Permissions-Policy` now allows `geolocation=(self)`.
- Hero motto: weight 600, tighter tracking; the second line turns over every 3.2 s between three phrases ("No runaround." / "No hidden costs." / "No stale ads."), only while the hero is on screen and the tab is visible, never under reduced motion. Phones now get the motto rise-in too.
- The landing page survives an API outage: the deck shows a short message linking to search, the hero widget and phone section leave out their live parts, and area counts are hidden instead of being shown as zero.
- Phone pass 2 (phone-expert subagent): the phone hero is calm (a two-line caption with an icon-only locate button, the motto, chips and search; the body paragraph and "last confirmed" hide at ≤ 600 px), and pricing is stacked again on phones and at 768 (renter first on the sky blend, Owner Pro compact).
- The landing's scroll chapters moved to `features/landing/landing-scroll.ts`, loaded after first paint with GSAP and Lenis; the area table and caption wording load only when someone uses their location.
- Initial JS (gzip, HTML-linked scripts, excluding noModule polyfills): landing 169.8 KB, search 169.8, sign-in 166.7, about 159.8, help 158.9, terms 154.3 (budget 170). The account chip now loads only for signed-in people. Landing and search have almost no room left.

- Phone pass (phone-expert subagent):
  - pricing stays three columns side by side on phones, as one blended block with subgrid-aligned rows;
  - two-tone headings break per sentence;
  - the footer is a 2×2 grid instead of a sideways scroll;
  - deck photos are full-bleed;
  - owner step digits are centred;
  - the final CTA wraps cleanly in Bangla;
  - Bangla hero line height is fixed at every width.
- Checks: typecheck, lint and unit tests (54) pass. Playwright: 91 passed, 5 skipped; 4 desktop tests failed under the full parallel run on the dev server and passed when re-run on their own. Production build passes.

- Sign-up is visible: `/signup` runs the same code flow with sign-up wording, the header shows "Sign in" and "Sign up" from 768 px (phones show "Sign in", whose page links to sign-up), and each page links to the other.
- Copy: bn and en rewritten around the motto in a spoken voice. "Listing/lister" (লিস্টিং/লিস্টার) became "place/owner/ad" (জায়গা/মালিক/বিজ্ঞাপন) for renters. Staff tools keep their terms.

## Redesign, list flow and free hosting · 14 December 2026

- **Owner dashboard redesign:** one meaning per colour (midnight key figures, green showing or done, maroon needs you, navy and sky in progress, grey set aside) across the owner page, the reviewer preview and the listing page. A flat midnight head band holds the title, the action and the figures; "Need your answer" lifts out of the band when above zero. The rail is white. Notes in `design/pages/workspaces.md`.
- **Listing page:** each section on its own ground (checks and getting around on white cards, the place on sky, before you pay on warm), features and rules as chips, and the monthly total on a midnight head in the price card. Notes in `design/pages/listing-detail.md`.
- **List flow on the API:** "Send for review" saves the draft to the signed-in account (`/v1/me/places`, create or update with the version read) and submits it; signed out it asks to sign in and keeps the draft on the device. The done page says "Sent for review" or "Saved to your account".
- **Free hosting plan:** `DEPLOY_FREE.md`, ADR 0012, production stages for both images, `infra/deploy/` and a manual deploy workflow.
- **Header:** Bangla links no longer wrap at 1024; the header "List your place" button shows from 1280 (and below 1024).
- **Handover:** `HANDOVER.md` for the teammate who continues.

## Landing preloader fix

- The root layout loads the preloader through an asynchronous local script marked render-blocking. A language switch can update the layout without React trying to mount an inline script. The cover still releases itself if the app scripts fail, and stays off with reduced motion or Save-Data.

## Smart features, all of Dhaka and a new look · 24 and 25 December 2026

- **All of Dhaka (ADR 0015):** 21 areas with their blocks in search, the map, the landing, the list form and the sample data (105 sample places, 32 listers). Crowded map prices shrink to dots.
- **Smart features (ADR 0016), from rules and our own data, no paid AI:**
  - search in your own words, in English, Bangla or Banglish ("rampura te 5000 er moddhe meyeder seat"), with the words it did not understand shown;
  - "within 30 minutes of" a campus or office area; travel estimates on each place;
  - a rent guide for owners once an area has 10 comparable places;
  - reasons to look closer for the review desk: a photo used elsewhere, a rent far below similar places, unknown costs, earlier reports;
  - a warning beside a message that asks for money before a visit;
  - one-tap reconfirming from a link on days 7, 10 and 13; a place leaves search on day 14;
  - a printable To-Let board with a QR code.
- **Assistant (ADR 0018, [design note](design/pages/assistant.md)):** "Ask FindSpace" in the hero, in a corner button on wide screens and on phones. It searches, answers about the home that is open, explains renting and the site, opens pages and starts alerts, in English, Bangla and Banglish. It runs on rules; with a key it understands more. Gemini is asked first (its free tier needs no card), then OpenAI ([FOUNDER_SETUP.md](FOUNDER_SETUP.md) §6). A real answer from either has not been seen yet: no Gemini key is set, and the OpenAI account has no credit.
- **Vacancy alerts:** the moment a place opens, every alert it fits is told by email or SMS, with the place, its full cost and a link, and the site shows it as new until it is opened.
- **New pages:** messages between renters and owners, account (`/me`), admin console (`/admin`, below), confirm (`/confirm`), privacy.
- **Lister side:** photo uploads with location data removed, a note with a sent-back place, the 14-day cut-off.
- **Google sign-in (ADR 0014):** set up for localhost. Before launch it needs the production address and publishing in Google Cloud.
- **Landing:** three steadied moving skylines take turns behind the headline, each answering one problem; a storyboard advert (walk, call, scroll, repeat, or search once) closes the page; the 3D chapter uses local texture copies. The page is about half as long as on 24 December. Example costs, dates and names come from a vacant place in the database. The films and the man in the advert are illustrations; listing photos are always real.
- **Feedback:** a person writes how it went on their account page, staff read it in the console, and it shows on the landing with the first name only (`GET /v1/stories`, `/v1/me/story`, `modules/reputation`). Four labelled sample stories show until the first real one is published.
- **Admin console (`/[lang]/admin`, ADR 0017):** Overview (what waits, four weeks of activity, targets), Places (review, with a search that reaches every waiting place, find any place, take one down), Complaints, Questions, Stories, People (masked contact details, suspend and allow again, roles), Money (a book kept by hand, six months, spreadsheet) and Log. Roles: Reviewer, Support, Finance, admin. The database refuses to change the log or the money book. `manage.py make_admin <email>` makes the first admin.
- **Header:** always in view while scrolling, and "List your place" never shows twice on one screen.
- **Sign-up answers are used:** the category and area a renter gives at sign-up fill the search on every later visit until they change it.
- **Without Docker:** `pnpm api` runs PostgreSQL with PostGIS, Redis and the API on Windows (`infra/local/README.md`).
- **Deploy:** nightly database backup, uploaded photos served by the front web server (both stay on the server's disk for now), an ARM-ready PostGIS image. Not yet built on an ARM server.
- **Speed (production build on this PC, 390 px, CPU ×4, 1.6 Mbps, 150 ms latency):**

  | Page            | Largest paint | Initial JS, gzip |
  | --------------- | ------------- | ---------------- |
  | Landing en / bn | 2.0 s / 2.4 s | 168 KB           |
  | Search          | 1.7 s         | 168 KB           |
  | Listing         | 1.8 s         | 169 KB           |
  | Sign in         | 1.4 s         | 166 KB           |
  | List your place | 1.9 s         | 157 KB           |
  | Help            | 1.4 s         | 157 KB           |

  Layout shift is at most 0.003 on all of them. These are with the assistant in place. The signed-in owner page (205 KB) and messages (237 KB) are above the public budget.

- **Shared looks** (button, input, chip, skeleton) live in the components layer of `packages/ui/src/styles.css`, so a class where they are used wins without `tailwind-merge`. In development the console names any two classes that undo each other.
- **Checks:** on 26 December, 324 API tests, 90 web unit tests, 10 format tests and 170 browser tests on the production build with a new test database, at desktop and phone size, all passed (20 more are for the other size only). Each feature was also followed from the page to its database row and back after a reload. axe finds nothing on the public, renter, owner and review-desk pages except where it cannot see the photo behind the header, and map dots that overlap (the list beside the map has the same places). Lighthouse and a real phone are still to do.

## Founder review · 26 December 2026

- **Search:** a wide page of equal cards with bigger photos and our own icons, 24 at a time ([note](design/pages/search-results.md)). All details of a place are on one sheet on its page ([note](design/pages/listing-detail.md)).
- **Messages:** visits with a day and hour that are agreed, moved or cancelled; quick replies; "Seen"; the place beside the conversation; WhatsApp when the owner allows it ([note](design/pages/workspaces.md)).
- **Landing:** the map and the answer to the four problems rise as cards; pricing with real numbers (ADR 0019); an "add it to your phone" part; a full footer with the developer's credit; no light pink, no labels about how pictures were made.
- **Terms and Privacy** rewritten for how the product works today. A lawyer still has to read them.
- **Staff second step** (ADR 0020), also in front of Django Admin.
- **One sample data source:** `apps/api/seed/sample-listings.json`. The second copy in TypeScript is gone, and so is the web's fixture search.
- **Browser tests have a database of their own** (`pnpm api:test`), and one test follows a place from its owner's form through review, search, messages and a visit to a sign-off.

## Next steps, in order

The plan for every page is [design/PAGES_PLAN.md](design/PAGES_PLAN.md).

1. Production for 0 taka (ADR 0012, [DEPLOY_FREE.md](DEPLOY_FREE.md)): the founder makes the Oracle Cloud account and server, then a teammate follows the steps. The first build on that ARM server is untested. Still to build: an uptime check.
2. From the founder (step by step in [FOUNDER_SETUP.md](FOUNDER_SETUP.md)): an SMS gateway, an email sender and a Cloudflare Turnstile key. SMS and email codes are off in production until then. For Google, the production address and "Publish app".
3. Decide who visits places: covering all of Dhaka means site checks across the whole city.
4. Try the site on a mid-range Android phone: first paint, scrolling and the 3D chapter. Run Lighthouse (not installed locally).
5. Before launch:
   - a lawyer's review of the Terms and Privacy pages;
   - a native speaker's review of the Bangla text;
   - replace the sample places with real ones;
   - decide HSTS preload for the production domain (silenced in `config/settings/prod.py` until then).

## Open questions for the founder

- Should the GitHub repo be private? The plan (§16.2) assumes a private repo; it is public today.
- Bangla copy: English is the default language (ADR 0006); the Bangla strings on every page need a native review.

## Decisions log

See `adr/`. Short form:

- 0001 Record decisions as ADRs.
- 0002 Monorepo with pnpm + Turborepo; Next.js frontend; PostgreSQL/PostGIS.
- 0003 Static HTML prototype for the landing exploration.
- 0004 App pages are built directly in Next.js, not as more HTML prototypes.
- 0005 Django backend (Django REST Framework, GeoDjango, Celery) instead of NestJS.
- 0006 English is the default language; Bangla is a full second language.
- 0007 A white page; navy, midnight and maroon.
- 0008 Show plans before they are on sale; dated checks for renters.
- 0009 The API in Docker; search reads a projection (local work without Docker came later, see `infra/local/README.md`).
- 0010 Sign-in, idempotent writes and CSRF on Django itself.
- 0011 Redis, Celery and Argon2; staff roles as Django groups.
- 0012 Zero-cost hosting on one server for the pilot.
- 0013 The review desk lives in the web app.
- 0014 Google sign-in through our own API; no Facebook for now.
- 0015 All of Dhaka from the start.
- 0016 Smart features run on rules and our own data.
- 0017 One admin console; a log and a money book that cannot be rewritten.
- 0018 An assistant on rules, with Gemini when there is a key; alerts at the moment a home is vacant.
- 0019 One price for owners, once per place; Owner Pro later.
- 0020 Staff give a code from their phone before the console opens.
