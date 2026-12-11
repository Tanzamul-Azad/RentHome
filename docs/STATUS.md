# Project status

Last updated: 11 Dec 2026. Update this file at the end of every working session.

## Where we are

- **Planning:** `MASTER_PLAN.md` v1 done. Design direction v0.2 (colour Option E "Midnight & Off-white" is the working default, not yet locked).
- **Landing page:** prototype `prototype/v4-blend.html` is the agreed direction:
  - hero with the Pexels sunset drone video (39790832), served at the sharpest size per screen
  - rooms deck
  - "Behind one of these windows" chapter with a living photo
  - area map
  - realistic 3D "How we check" street (Poly Haven CC0 textures)
  - FAQ and footer
- **Product code (`apps/web`, Next.js 16 with Cache Components, Tailwind 4):** every public page is built and linked, in bn and en:
  - **Landing** `/[lang]` (`/` → `/en`): a port of the prototype with GSAP, Lenis, three.js and MapLibre, loaded after first paint and fully undone on unmount; deck cards and area counts come from the same sample listings as search.
  - **Search** `/search`, **Listing detail** `/listing/[id]`, **Lister flow** `/list` → `/list/place` → `/list/cost` → `/list/review` → `/list/done` (draft kept in the browser), **Sign in and sign up** `/signin` (see below), **Trust and safety**, **About**, **Help**, a localized 404 and error pages.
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
- **Backend:** planned in Django (ADR 0005); `apps/api` holds the module READMEs only.

- **Visual uplift (11 Dec 2026):**
  - English is the default language (ADR 0006).
  - The canvas is warm off-white.
  - Content pages (about, safety, help, list intro, sign-in, 404) have blended hero panels, our own Dhaka street drawing, working-component art, scroll reveals and a midnight footer.
  - Phones have a bottom tab bar below 1024 px.
  - The "never dull" rule is in the design skill §2b.

## Next steps, in order

The detailed plan for every page not built yet, and for the shared buttons, forms, pagination, back-and-forth and retry rules, is [design/PAGES_PLAN.md](design/PAGES_PLAN.md). Phase A is approved and under way: page 1 (sign in and sign up) is built; page 2 (search results: pagination, save, alerts) is next.

1. Run axe and Lighthouse on the pages other than sign-in (sign-in has axe in its tests; Lighthouse itself is not installed). The JS budget per route is measured above; search and list are within 4 KB of it.
2. Scaffold `apps/api` in Django (identity, geo, inventory first) and the `infra/docker` compose file. Then replace the fixtures with the API, set `usingSampleData` to false in `apps/web/src/features/search/data.ts`, connect sign-in to django-allauth (SMS gateway, Google and Facebook apps, email sender, Turnstile) and save list-flow drafts to the API.
3. Add CI (`.github/workflows`): lint, typecheck and test are already wired through Turborepo.
4. Before launch:
   - self-host General Sans (it loads from the Fontshare CDN today) and the landing's Poly Haven textures (hotlinked today);
   - add Terms, Privacy and Cookie pages, then link them from the footers;
   - add a favicon and app icons;
   - add a save button to the cards once accounts exist.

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
