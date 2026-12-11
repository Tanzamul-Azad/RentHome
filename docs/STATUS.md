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
- **Product code:** the monorepo skeleton and docs exist; no app is scaffolded yet.

## Next steps, in order

1. Scaffold `apps/web` (Next.js App Router, Tailwind, next-intl) and `packages/ui` (tokens from the prototype, shadcn/ui base).
2. Build the **Search results** page, then **Listing detail**, then the **Owner listing flow**, then the **Trust/About/Help** pages. Use sample data from `packages/contracts` fixtures until the API exists. Build each page desktop-first, then do the phone pass, then the four-width review.
3. Port the landing page into `apps/web`.
4. Scaffold `apps/api` in Django (identity, geo, inventory first) and the `infra/docker` compose file, then replace the sample data with the API.
5. Add CI (`.github/workflows`) once the first app has lint, typecheck and test scripts.

## Open questions for the founder

- Should the GitHub repo be private? The plan (§16.2) assumes a private repo; it is public today.
- Lock the colour option (E is the working default).
- Bangla copy: the landing is English-first for now; Bangla strings come with `packages/i18n`.

## Decisions log

See `adr/`. Short form:
- 0001 Record decisions as ADRs.
- 0002 Monorepo with pnpm + Turborepo; Next.js frontend; PostgreSQL/PostGIS.
- 0005 Django backend (Django REST Framework, GeoDjango, Celery) instead of NestJS.
- 0003 Static HTML prototype for the landing exploration.
- 0004 App pages are built directly in Next.js, not as more HTML prototypes.
