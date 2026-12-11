# prototype: design reference, not production code

Static HTML landing explorations, used to decide the look, the motion and the content before building in `apps/web`.

| File | What |
|---|---|
| `v4-blend.html` | **Current landing.** Hero video, rooms deck, window chapter, map, 3D "How we check" street, FAQ, footer. |
| `v1`–`v3-*.html` | Earlier explorations, kept for reference. |
| `index.html` | List of versions. |
| `font-specimen.html` | Type tests. |
| `shared/` | Shared CSS/JS: tokens and components (`shared.css`), media URLs (`shared.js`), 3D scene (`building3d.js`), QA helpers (`audit.js`, `perf-probe.js`). |
| `assets/` | Brand art for the landing (never used as listing photos). |

Run it: `pnpm prototype` (or `python -m http.server 4321 --directory prototype`), then open http://localhost:4321/v4-blend.html.

QA in the browser console: `RAH_AUDIT()` reports overflow, overlaps, tiny text and the type scale.

Rules: data here is sample data. Third-party media are hotlinked (Pexels, Unsplash, Poly Haven CC0) and credited in the footer.
Do not copy prototype code into `apps/web` as is: rebuild it with `packages/ui` components and tokens.
