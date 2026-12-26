<h1>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="apps/web/public/icons/findspace-inverse.svg">
    <img src="apps/web/public/icons/findspace.svg" alt="FindSpace" width="300">
  </picture>
</h1>

![The FindSpace landing page on sample data: "Every To-Let. One place." over city roofs at dusk, with a search bar for seats, rooms, mess and flats](docs/landing.webp)

**Verified, currently vacant seats, rooms, mess and flats for students and young workers in Dhaka.**

Every listing shows who checked it and when, how recently someone confirmed it is still empty, and the full monthly cost.

> ঢাকায় শিক্ষার্থী ও তরুণ চাকরিজীবীদের জন্য যাচাই করা, এখন খালি সিট, রুম, মেস ও ফ্ল্যাট। প্রতিটি লিস্টিংয়ে থাকে কে কবে দেখেছে, কত আগে কনফার্ম হয়েছে, আর মাসের মোট খরচ।

**Status:** the web app and the API are built and work together on sample data, in English and Bangla, for all of Dhaka. Real places, hosting and the outside accounts come next. [See what's next](docs/STATUS.md).

## What works today

**For renters**

- **Search:** find a seat, room, mess or flat on a map, with its full monthly cost
- **Ask FindSpace:** an assistant on every page that searches, explains renting and opens pages, in English, Bangla or Banglish
- **Messages and visits:** write to the owner on the site and agree on a time to visit. Owners can add WhatsApp if they want to
- **Vacancy alerts:** a text or email when a home that fits is vacant (sending needs an SMS gateway or email sender)

**For owners**

- **Post a place:** a step-by-step form that keeps the draft in the browser until it is sent for review
- **Owner desk:** places, messages and visits in one place, with a check that each home is still vacant
- **To-Let board:** a printable A4 board with a QR code that opens the listing

**For the team and advertisers**

- **Admin console:** review places, handle complaints and questions, people, roles, a money book and a log. Staff sign in with a second step
- **Advertise with FindSpace:** a page where businesses send a campaign proposal

Everyone signs in by phone code, email or Google. The site works in English and Bangla, automated accessibility tests cover the main pages, and each page has a JavaScript size budget.

## Run it locally

You need Node.js 22 or newer.

```sh
git clone https://github.com/Tanzamul-Azad/FindSpace.git
cd FindSpace
corepack enable
pnpm install
pnpm dev
```

`pnpm dev` starts the web app. It reads its data from the API, so start that too: with Docker (`docker compose -f infra/docker/compose.yaml up -d`) or, on Windows without Docker, with `pnpm api` ([how to set it up](infra/local/README.md)).

Open http://localhost:3000.

On Windows, once the API is set up, `python run.py` starts the database, the API and the web app together and opens the site. Ctrl+C stops all three.

| Command                            | What it does                                                                |
| ---------------------------------- | --------------------------------------------------------------------------- |
| `pnpm lint`                        | Lint every package                                                          |
| `pnpm typecheck`                   | Check types                                                                 |
| `pnpm test`                        | Run unit tests                                                              |
| `pnpm --filter @findspace/web e2e` | Run browser and accessibility tests with Playwright                         |
| `pnpm prototype`                   | Serve the original landing prototype at http://localhost:4321/v4-blend.html |

## Built with

| Area            | Tools                                                                   |
| --------------- | ----------------------------------------------------------------------- |
| Web             | Next.js 16, React 19, TypeScript, Tailwind CSS 4                        |
| Maps and motion | MapLibre, GSAP, three.js                                                |
| Tests           | Vitest, Playwright, axe, pytest                                         |
| Backend         | Django 5, Django REST Framework, PostgreSQL with PostGIS, Celery, Redis |
| Monorepo        | pnpm, Turborepo                                                         |

## Find your way around

| Path                     | What is there                                                                                                                             |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- |
| [`apps/web`](apps/web)   | The Next.js app                                                                                                                           |
| [`apps/api`](apps/api)   | The Django backend: REST API, admin and background jobs                                                                                   |
| [`packages`](packages)   | Shared UI, data contracts, translations and config                                                                                        |
| [`prototype`](prototype) | The first landing page, kept as a design reference                                                                                        |
| [`docs`](docs)           | [Requirements](docs/REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md), [full plan](docs/MASTER_PLAN.md) and [status](docs/STATUS.md) |

Hosting it for free is explained in [DEPLOY_FREE.md](docs/DEPLOY_FREE.md).

## Team

- **Tanzamul Azad** ([@Tanzamul-Azad](https://github.com/Tanzamul-Azad)): founder and developer
- **Azfar Labib** ([@Azfar99](https://github.com/Azfar99)): the FindSpace branding and logo, the advertising page, the pricing section and the card animation

Want to help? Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## Credits

Landing media: photos from Unsplash and 3D textures from Poly Haven (CC0). The moving skylines and the people on our own pages are made with AI; listing photos never are. Everything third-party is listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

## Licence

All rights reserved. You may read the code here, but not copy or reuse it without permission: see [LICENSE](LICENSE).
