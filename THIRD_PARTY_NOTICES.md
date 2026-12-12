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
| General Sans (Fontshare CDN for now) | Latin text | ITF Free Font License |
| Turborepo, Prettier, ESLint, TypeScript | Tooling | MIT / MIT / MIT / Apache-2.0 |
| Mock Service Worker (MSW) | Mock API in development and browser tests | MIT |
| Vitest, @vitejs/plugin-react, jsdom, Testing Library | Unit and component tests | MIT |
| Playwright | Browser tests | Apache-2.0 |
| axe-core (`@axe-core/playwright`) | Accessibility checks in browser tests | MPL-2.0 |

## Media

| Item | Use | Licence |
|---|---|---|
| Pexels video [39790832](https://www.pexels.com/video/39790832/) (aerial Dhaka at sunset) | Landing hero video and three locally sized WebP poster frames | Pexels licence (free use, attribution appreciated) |
| Unsplash photos (rooms, buildings, window chapter) | Landing marketing imagery; placeholder photos in sample listings (`packages/contracts` fixtures) | Unsplash licence |
| Poly Haven textures (white_stucco, plastered_wall, concrete_pavement, asphalt_04) and HDRI (qwantani_noon_puresky) | 3D chapter | CC0 |

The local demo files in `apps/web/public/sample/` are existing Unsplash renditions from the project image cache. Their filenames retain the source IDs from `https://images.unsplash.com/photo-{id}`. Real listings use on-site photographs.
