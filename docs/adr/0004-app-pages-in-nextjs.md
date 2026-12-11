# ADR 0004: Build app pages directly in Next.js

Date: 11 Dec 2026 · Status: accepted

**Context:** The next pages (search results, listing detail, owner flow, trust pages) repeat the same pieces (listing card, price total, freshness, evidence chips, filters). They need bn/en strings, real loading/empty/error states, and server rendering for SEO. The visual language is already settled by the landing prototype.

**Decision:**
- Build these pages in `apps/web` with components from `packages/ui`.
- Use sample data until the API exists.
- Figma stays optional, for handoff screens only.

**Consequences:** No second rebuild of prototype pages. The first page takes longer because the app and the design system must be scaffolded first.
