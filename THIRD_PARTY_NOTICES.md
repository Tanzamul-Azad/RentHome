# Third-party notices

Everything third-party that ships in, or is loaded by, this project, with its licence.
Add a row in the same pull request that adds the dependency or asset.

## Landing prototype (`prototype/`, loaded from CDNs)

| Item | Use | Licence |
|---|---|---|
| GSAP 3 (ScrollTrigger, SplitText) | Scroll animation | GreenSock standard "no charge" licence |
| Lenis | Smooth scrolling | MIT |
| three.js r170 | 3D "How we check" chapter | MIT |
| MapLibre GL JS 5 | Area map | BSD-3-Clause |
| OpenFreeMap tiles (positron), OpenStreetMap data | Map tiles | OpenFreeMap terms; data © OpenStreetMap contributors, ODbL |
| General Sans (Fontshare) | Display and body type | ITF Free Font License |
| Instrument Serif (Google Fonts) | Accent serif | SIL Open Font License 1.1 |

## Web app (`apps/web`, `packages/*`; installed from npm)

| Item | Use | Licence |
|---|---|---|
| Next.js 16, React 19 | Framework | MIT |
| Tailwind CSS 4 | Styling | MIT |
| Zod 4 | Data schemas | MIT |
| MapLibre GL JS 5 | Search map, landing areas map | BSD-3-Clause |
| OpenFreeMap tiles (positron), OpenStreetMap data | Map tiles | OpenFreeMap terms; data © OpenStreetMap contributors, ODbL |
| GSAP 3 (ScrollTrigger, SplitText) | Landing scroll story | GreenSock standard "no charge" licence |
| Lenis | Landing smooth scrolling | MIT |
| three.js | Landing 3D "How we check" chapter | MIT |
| lucide-react | Icons | ISC |
| clsx, tailwind-merge | Class names | MIT |
| Radix UI primitives (`radix-ui`) | Dialog and menu behaviour (focus, keyboard, screen readers) | MIT |
| Sonner | Toast messages | MIT |
| input-otp | One-time-code input (SMS autofill, paste) | MIT |
| Noto Sans Bengali, Instrument Serif (self-hosted by `next/font`) | Bangla text, wordmark | SIL Open Font License 1.1 |
| General Sans 400, 500, 600 (Fontshare files, self-hosted in `apps/web/src/fonts` via `next/font/local`) | Latin text | ITF Free Font License |
| Turborepo, Prettier, ESLint, TypeScript | Tooling | MIT / MIT / MIT / Apache-2.0 |
| Vitest, @vitejs/plugin-react, jsdom, Testing Library | Unit and component tests | MIT |
| Playwright | Browser tests | Apache-2.0 |
| axe-core (`@axe-core/playwright`) | Accessibility checks in browser tests | MPL-2.0 |

## API (`apps/api`; installed from PyPI, images from Docker Hub)

| Item | Use | Licence |
|---|---|---|
| Django 5.2 | Web framework, admin, sessions, sign-in | BSD-3-Clause |
| Django REST Framework | REST API | BSD-3-Clause |
| drf-spectacular | OpenAPI schema | BSD-3-Clause |
| django-environ | Settings from the environment | MIT |
| psycopg 3 | PostgreSQL driver | LGPL-3.0 |
| gunicorn | Production web server | MIT |
| argon2-cffi | Password hashing (Argon2id) | MIT |
| redis-py | Cache, sessions and rate limits in Redis | MIT |
| Celery | Background jobs and schedules | BSD-3-Clause |
| PostGIS image (`postgis/postgis`) | Database with geography | GPL-2.0 (PostGIS), PostgreSQL licence |
| Redis image (`redis:7.4-alpine`) | Cache and job broker | BSD-3-Clause |
| pytest, pytest-django, ruff, mypy, django-stubs | Tests, lint, types | MIT |

## Media

| Item | Use | Licence |
|---|---|---|
| WhatsApp mark (glyph from Simple Icons) | Beside the way to write to an owner on WhatsApp | Drawing CC0; the mark is a trademark of WhatsApp LLC, used only to name its service |
| City and evening films (`landing/hero/city-*`, `dusk-*`), made with Google Flow for this site | Landing hero | Our own output under Google's terms |
| Unsplash photo 1630987437576-92688f9ad653 (`landing/hero/monsoon-*`), set moving with Google Flow | Landing hero | Unsplash licence, which asks for no credit |
| Pictures of people (`landing/advert/`, `src/images/scenes/`), made with Google Flow for this site | Landing advert, page openers, sign-in | Our own output under Google's terms. Never used for a listing |
| Unsplash photos 1767330854970-2d5b44fae382 (`places/street`) and 1794646255627-f556214ee834 (`places/morning`) | Sign-in code step, closing band | Unsplash licence |
| Unsplash photos (rooms, buildings) | Landing marketing imagery; placeholder photos in sample listings (`apps/api/seed/`) | Unsplash licence |
| Poly Haven textures (white_stucco, plastered_wall, concrete_pavement, asphalt_04) and HDRI (qwantani_noon_puresky) | 3D chapter; small copies in `landing/street/` | CC0 |

The local demo files in `apps/web/public/sample/` are existing Unsplash renditions from the project image cache. Their filenames retain the source IDs from `https://images.unsplash.com/photo-{id}`. Real listings use on-site photographs.
