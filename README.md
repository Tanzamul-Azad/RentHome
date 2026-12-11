# bharaghor (Rent-a-Home)

Verified, currently vacant seats, rooms and mess for students and young workers in Dhaka.
Every listing shows who checked it and when, how fresh its availability is, and the full monthly cost.

> ঢাকায় শিক্ষার্থী ও তরুণ চাকরিজীবীদের জন্য যাচাই করা, এখন খালি সিট, রুম ও মেস। প্রতিটি লিস্টিংয়ে থাকে কে কবে দেখেছে, কত আগে কনফার্ম হয়েছে, আর মাসের মোট খরচ।

**Status:** planning and design are done for the pilot (Rampura and Banasree), and the landing page prototype is ready.
The product apps are being scaffolded next. See [docs/STATUS.md](docs/STATUS.md).

## Repository

| Path | What |
|---|---|
| [`apps/web`](apps/web) | Next.js PWA: public pages, renter and lister workspaces |
| [`apps/admin`](apps/admin) | Staff console |
| [`apps/api`](apps/api) | NestJS modular monolith (15 modules) |
| [`apps/worker`](apps/worker) | Background jobs |
| [`packages`](packages) | Shared UI, contracts, i18n, config, testing |
| [`prototype`](prototype) | Static HTML landing prototype (design reference) |
| [`docs`](docs) | Plan, requirements, architecture, design, decisions |

## Quick start

```bash
# landing prototype (no install needed, Python 3)
pnpm prototype            # or: python -m http.server 4321 --directory prototype
# then open http://localhost:4321/v4-blend.html

# product apps (once scaffolded)
corepack enable
pnpm install
pnpm dev
```

## Docs

- [STATUS](docs/STATUS.md): where we are, next steps
- [REQUIREMENTS](docs/REQUIREMENTS.md): scope, trust rules, targets
- [ARCHITECTURE](docs/ARCHITECTURE.md): folder map, boundaries, stack
- [MASTER_PLAN](docs/MASTER_PLAN.md): the full plan
- [CONTRIBUTING](CONTRIBUTING.md) and [CLAUDE.md](CLAUDE.md): how to work here (people and AI agents)

## Credits

Landing media: video from Pexels, photos from Unsplash, 3D textures from Poly Haven (CC0). All are hotlinked and credited in the page footer.
