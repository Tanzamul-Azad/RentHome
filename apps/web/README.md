# apps/web: the public PWA (Next.js 16, App Router)

Renters search here and contact listers; listers add and manage their places. Public pages are server-rendered for SEO and speed.

```bash
pnpm --filter @renthome/web dev         # http://localhost:3000 → /en (landing); search needs the API:
                                        # copy .env.example to .env.local and start infra/docker
pnpm --filter @renthome/web typecheck   # next typegen + tsc
pnpm --filter @renthome/web lint
```

## Next.js 16 notes (read before writing code)

This version differs from older Next.js. `AGENTS.md` here is written by Next itself; read the guide in `node_modules/next/dist/docs/` for any API you are unsure of.
- **Cache Components are on.** Anything that reads `searchParams`, `cookies()`, `headers()` or the current time renders inside `<Suspense>` with a skeleton fallback. Static parts form the instant shell.
- **`middleware` is now `proxy.ts`.**
- **Locale:** `[lang]` is the root segment. Server code reads it with `getLocale()` / `getDictionary()` from `src/i18n/dictionary.ts`, which uses `next/root-params`. Client components receive the strings they need as props.
- **Route types:** `PageProps<'/[lang]/search'>` and `LayoutProps` come from `next typegen`, which `typecheck` runs.

## Source layout

```
src/
  app/[lang]/          routes only: thin pages that compose features
    layout.tsx         <html lang>, fonts
    page.tsx           the landing page (its own nav and footer)
    (site)/            every other page, with the shared header, footer and page transitions:
                       search, listing/[id], list (intro, place, cost, review, done), signin,
                       me/saved, me/saved/compare, safety, about, help, not-found and a catch-all 404
  features/<name>/     UI and data for one feature: landing, search, listing, list, auth, saved
  components/          app-wide pieces (header, footer, error view, transitions)
  i18n/                dictionary loading for server components
```

## Pages, in build order

| Page | Route | Status |
|---|---|---|
| Landing (port of `prototype/v4-blend.html`) | `/[lang]` (`/` redirects to `/en`) | built |
| Search results | `/[lang]/search` | built; results, map markers and filter counts from the Django API (`API_URL`, see `.env.example`); pages of 20 (`?shown=`); save hearts and alerts against the mock API |
| Saved places and comparison | `/[lang]/me/saved`, `/[lang]/me/saved/compare` | built with account-specific mock saves and sample inventory. Pick two places to compare. |
| Listing detail | `/[lang]/listing/[id]` | built |
| Lister flow | `/[lang]/list`, `/list/place`, `/list/cost`, `/list/review`, `/list/done` | built; the draft lives in this browser only (no API yet) |
| Sign in and sign up | `/[lang]/signin?step=…&next=…` | built; against the mock API |
| Trust and safety, About, Help | `/[lang]/safety`, `/about`, `/help` | built |

Each page has a design note in `docs/design/pages/`.

## Rules

- Server components by default; a client component only where there is interaction. Filters are links (URL state), so search works without client JavaScript.
- UI pieces come from `packages/ui`, data shapes from `packages/contracts` and strings from `packages/i18n`.
- Heavy libraries (MapLibre) load in their own chunk after the list renders.
- **Saved places and alerts:** `features/saved` holds the heart, the alert button and dialog, and the "Sign in to save" prompt (one host in the site layout). Per-person data loads only once someone is signed in (`user-resource.ts`); saves change at once and roll back if the server says no. A signed-out action returns from sign-in with `?save=<id>` or `?alert=1`, which the page finishes and then removes. Dialogs and the API module (Zod) load on first use.
- **Landing:** `features/landing` is a port of the approved prototype. `landing.css` is the prototype's CSS scoped under `.landing`; page-state classes (`is-ready`, `no-3d`, `no-map`, `pl-on`…) sit on `<html>` while the landing is mounted and are removed on unmount. `landing-motion.tsx` loads GSAP, Lenis, MapLibre and three after first paint and undoes everything on unmount. Reduced motion and Save-Data get every section at rest, with no video, WebGL or smooth scroll.
- Check every page at 390, 768, 1024 and 1440 wide, in bn and en, before calling it done. The phone layout is designed on purpose, not squeezed.
- Budgets: LCP ≤ 2.5 s on mid-range Android over 4G; initial JS ≤ 170 KB gzip; CLS ≤ 0.1.
