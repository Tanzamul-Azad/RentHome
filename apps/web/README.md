# apps/web: the public PWA (Next.js, App Router)

Renters search and contact owners here; owners list and manage their places. Public pages are server-rendered for SEO.

**Status:** next to build. Pages are built here directly (ADR 0004), one at a time, in this order:

1. Search results (list ⇄ map, filters, 20 per page, empty and error states)
2. Listing detail (photos, freshness, evidence chips, full monthly cost, rules, approximate area map, visit request)
3. Owner listing flow (3 steps, phone-first, save and resume)
4. Trust and safety, About, Help
5. The landing page, ported from `prototype/v4-blend.html`

Planned route map (`src/app/[locale]/...`, locale = `bn` | `en`):

```
(public)/                 home (landing)
(public)/search           search results
(public)/l/[code]         listing detail
(public)/area/[slug]      area pages (SEO)
(public)/help, /safety, /about, /terms, /privacy
(auth)/sign-in            phone OTP, Google, email
(tenant)/saved, /messages, /alerts, /settings
(lister)/units, /units/new, /units/[id], /enquiries
```

Planned source layout:

```
src/
  app/          routes only: thin pages that compose features
  features/     search, listing, enquiry, lister-wizard ... (UI + hooks per feature)
  lib/          api client setup, auth session, analytics, flags
```

Rules:
- Server components by default; a client component only where there is interaction.
- UI pieces come from `packages/ui`; data shapes from `packages/contracts`; strings from `packages/i18n`.
- Every page is checked at 390, 768, 1024 and 1440 before it is called done. Phone layout is designed on purpose, not squeezed.
- Budgets: LCP ≤ 2.5 s on mid-range Android over 4G, initial JS ≤ 170 KB gzip, CLS ≤ 0.1.
