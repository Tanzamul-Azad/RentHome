# Project status

Last updated: 12 Dec 2026. Update this file at the end of every working session.

## Where we are

- **Planning:** `MASTER_PLAN.md` v1 done. Design direction v0.2 (colour Option E "Midnight & Off-white" is the working default, not yet locked).
- **Landing page:** prototype `prototype/v4-blend.html` is the agreed direction:
  - hero with the Pexels sunset drone video (39790832), served at the sharpest size per screen
  - a category catalogue with distinct room covers, prices and links to filtered results
  - "Behind one of these windows" chapter with a living photo
  - area map
  - realistic 3D "How we check" street (Poly Haven CC0 textures)
  - FAQ and footer
- **Product code (`apps/web`, Next.js 16 with Cache Components, Tailwind 4):** every public page is built and linked, in bn and en:
  - **Landing** `/[lang]` (`/` → `/en`): a port of the prototype with GSAP, Lenis, three.js and MapLibre, loaded after first paint and fully undone on unmount; deck cards and area counts come from the same sample listings as search.
  - **Search** `/search`, **Listing detail** `/listing/[id]`, **Lister flow** `/list` → `/list/place` → `/list/cost` → `/list/review` → `/list/done` (draft kept in the browser), **Sign in and sign up** `/signin` (see below), **Trust and safety**, **About**, **Help**, a localized 404 and error pages.
  - **Saved places** `/[lang]/me/saved` and **Compare** `/[lang]/me/saved/compare` use the signed-in account’s saved IDs.
  - Shared header and footer, view transitions between pages (`nav-forward` / `nav-back`).
  - A crawl from both landings followed every internal link (300 pages, 623 `#anchor` links): no 404s, no missing anchors.
  - Shared packages: `packages/ui` (tokens, chips, buttons, fields, choice cards, code input, dialog, menu, toasts, error summary), `packages/i18n` (bn/en messages and formatters, tested), `packages/contracts` (Zod shapes and sample fixtures).
  - Data comes from synthetic fixtures. The pages say so on screen.
- **Sign in and sign up (page 1 of PAGES_PLAN Phase A, 11 Dec 2026):** one route, `/[lang]/signin?step=…&next=…`.
  - Ways in: mobile number with a 6-digit SMS code, Google, Facebook, email with a code, email with a password.
  - Sign-up for new accounts: "About you" (name, what they are here for, gender with the reason it is asked, occupation and institution, 18+, terms) and, for people looking, "What are you looking for" (types, areas, total budget, move-in, alerts; skippable). It then opens their first search, or returns to `next`.
  - Every state: field errors, an error summary, wrong code with tries left, expired code, lock and rate-limit countdowns, provider cancelled or failed, offline, server down with a reference, "Didn't get the code?" dialog, toasts, and an account menu in the header with sign-out.
  - The API boundary (`apps/web/src/lib/api.ts`, `features/auth/auth-api.ts`) has its final shape: problem+json codes, Idempotency-Key, CSRF header. Until the Django API exists it answers from MSW mocks (`apps/web/src/mocks`, test values in its README).
  - Tests: Vitest unit tests (`pnpm --filter @renthome/web test`) and Playwright journeys with axe at desktop and phone sizes (`pnpm --filter @renthome/web e2e`), all passing. They include a slow-network journey (typing and tapping Continue before the scripts arrive keeps the number and sends it) and Back/Forward between steps.
  - The page is static: the step is read from the address in the browser, so the first HTML is the real phone form. Later steps, the API client and Zod load on demand and are fetched in the background while the person types.
  - Measured on the production build (11 Dec 2026), initial JS gzip, `noModule` polyfills excluded: landing 146 KB, sign-in 165, help 153, about 159, safety 153, listing 160, search 167, list 167 (budget 170). Sign-in on a throttled phone (4G, CPU ×4): LCP 1.0–1.2 s, CLS under 0.01. To stay under budget, shared code avoids the `@renthome/contracts` root (Zod), the account menu loads only when signed in, and Sonner loads when idle.
- **Search results (page 2 of PAGES_PLAN Phase A, 11 Dec 2026):** `/[lang]/search`.
  - A tinted results band (count, freshness, sample notice, "Alert me about new places like these"), pages of 20 with a real "Show 20 more" link (`?shown=40`; focus moves to the first new card and the count is read out), and an end-of-list block with the best filter to drop.
  - A budget search leaves out places whose total is only a lower bound and says how many ("9 more places might fit… Show them", `?unknown=1`). Each card says why it matches ("৳1,000 under your budget"), never claiming a place with an unknown cost is within budget.
  - Save hearts: instant, rolled back if the server refuses, "Removed" with Undo, safe against a tap before the saved list has loaded. Signed out, a heart or the alert button opens "Sign in to save places" and the action finishes after sign-in (`?save=<id>`, `?alert=1`).
  - Alerts: channels the account has (SMS, email), instant or daily; the band then shows "Alert on · Once a day, by SMS".
  - Mock endpoints for `/v1/me/saved` and `/v1/me/alerts` (see `apps/web/src/mocks/README.md`). 48 more seeded sample listings (deterministic, reusing the curated photos) so paging can be seen.
  - Phone pass: compact band and cards, full-width actions; dialog actions stay pinned to the bottom of tall sheets. The phone filter sheet now loads on first open.
  - Tests: Vitest for fixtures, matching, paging, sentences, why-it-matches and saving; Playwright with axe for paging, unknown costs, save and Undo, sign-in return, alerts and the phone sheet, at desktop and phone sizes. All pass.
  - Production build: search initial JS 168.6 KB gzip (budget 170). Throttled phone (4G, CPU ×4): LCP 1.8 s (en and bn), CLS ≤ 0.004. Card photos are AVIF at quality 60 and only the first is high priority.
- **Backend:** planned in Django (ADR 0005); `apps/api` holds the module READMEs only.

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

## Next steps, in order

The detailed plan for every page not built yet, and for the shared buttons, forms, pagination, back-and-forth and retry rules, is [design/PAGES_PLAN.md](design/PAGES_PLAN.md). Phase A is approved and under way: pages 1 (sign in and sign up) and 2 (search results: pagination, save, alerts) are built; page 3 (listing detail) has return navigation, jump links and save. Sharing and a demo report are now available. Live reporting needs the backend and a staff queue.

1. Run Lighthouse and check first paint and scrolling on a mid-range Android phone with live fonts, map tiles and video. Lighthouse is not installed locally.
2. Scaffold `apps/api` in Django (identity, geo, inventory first) and the `infra/docker` compose file. Then replace the fixtures with the API, set `usingSampleData` to false in `apps/web/src/features/search/data.ts`, connect sign-in to django-allauth (SMS gateway, Google and Facebook apps, email sender, Turnstile) and save list-flow drafts to the API.
3. Add CI (`.github/workflows`): lint, typecheck and test are already wired through Turborepo.
4. Before launch:
   - self-host General Sans (it loads from the Fontshare CDN today) and the landing's Poly Haven textures (hotlinked today);
   - add Terms, Privacy and Cookie pages, then link them from the footers;
   - add a favicon and app icons.

## Open questions for the founder

- Should the GitHub repo be private? The plan (§16.2) assumes a private repo; it is public today.
- Lock the colour option (E is the working default).
- Bangla copy: English is the default language (ADR 0006); the Bangla strings on every page need a native review.

## Decisions log

See `adr/`. Short form:
- 0001 Record decisions as ADRs.
- 0002 Monorepo with pnpm + Turborepo; Next.js frontend; PostgreSQL/PostGIS.
- 0003 Static HTML prototype for the landing exploration.
- 0004 App pages are built directly in Next.js, not as more HTML prototypes.
- 0005 Django backend (Django REST Framework, GeoDjango, Celery) instead of NestJS.
- 0006 English is the default language; Bangla is a full second language.
