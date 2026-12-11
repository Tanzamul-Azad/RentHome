# ADR 0003: Static HTML prototype for the landing exploration

Date: 10 Dec 2026 · Status: accepted

**Context:** The landing page needed many fast visual iterations with the founder (video, scroll chapters, 3D) before any product code existed.

**Decision:**
- Explore the landing as static HTML in `prototype/`, with GSAP, Lenis, MapLibre and Three.js from CDNs.
- No build step.
- The current version is `v4-blend.html`.

**Consequences:** Iterations were quick, but the prototype is not production code. It will be rebuilt in `apps/web` with `packages/ui`, and its motion will be re-checked against the performance budgets.
