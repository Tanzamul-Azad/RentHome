# bharaghor (Rent-a-Home)

![The bharaghor landing page: a search bar for seats, rooms and mess over a Dhaka sunset](docs/landing.webp)

**Verified, currently vacant seats, rooms and mess for students and young workers in Dhaka.**

Every listing shows who checked it and when, how recently someone confirmed it is still empty, and the full monthly cost.

> ঢাকায় শিক্ষার্থী ও তরুণ চাকরিজীবীদের জন্য যাচাই করা, এখন খালি সিট, রুম ও মেস। প্রতিটি লিস্টিংয়ে থাকে কে কবে দেখেছে, কত আগে কনফার্ম হয়েছে, আর মাসের মোট খরচ।

**Status:** the public pages and sign-in are built, in English and Bangla. They run on sample listings until the Django API is ready. The pilot covers Rampura and Banasree. [See what's next](docs/STATUS.md).

## What works today

- **Search and listings:** find a seat, room or mess on a map and see its full monthly cost
- **Post a place:** a step-by-step form that keeps your draft in the browser
- **Sign in and sign up:** by phone code, email, Google or Facebook, using mock responses for now
- **Trust, help and about pages** in both languages
- **Accessible and light:** automated accessibility tests cover sign-in, and each page has a JavaScript size budget

## Run it locally

You need Node.js 22 or newer.

```sh
git clone https://github.com/Tanzamul-Azad/RentHome.git
cd RentHome
corepack enable
pnpm install
pnpm dev
```

Open http://localhost:3000.

| Command | What it does |
| --- | --- |
| `pnpm lint` | Lint every package |
| `pnpm typecheck` | Check types |
| `pnpm test` | Run unit tests |
| `pnpm --filter @renthome/web e2e` | Run browser and accessibility tests with Playwright |
| `pnpm prototype` | Serve the original landing prototype at http://localhost:4321/v4-blend.html |

## Built with

| Area | Tools |
| --- | --- |
| Web | Next.js 16, React 19, TypeScript, Tailwind CSS 4 |
| Maps and motion | MapLibre, GSAP, three.js |
| Tests | Vitest, Playwright, axe, MSW |
| Backend (planned) | Django REST Framework, PostgreSQL with PostGIS, Celery, Redis |
| Monorepo | pnpm, Turborepo |

## Find your way around

| Path | What is there |
| --- | --- |
| [`apps/web`](apps/web) | The Next.js app |
| [`apps/api`](apps/api) | The planned Django backend: module outlines only for now |
| [`packages`](packages) | Shared UI, data contracts, translations and config |
| [`prototype`](prototype) | The first landing page, kept as a design reference |
| [`docs`](docs) | [Requirements](docs/REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md), [full plan](docs/MASTER_PLAN.md) and [status](docs/STATUS.md) |

Want to help? Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

Landing media: video from Pexels, photos from Unsplash and 3D textures from Poly Haven (CC0). Everything third-party is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
