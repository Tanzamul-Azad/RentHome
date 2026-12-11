# ADR 0002: TypeScript monorepo with pnpm and Turborepo

Date: 11 Dec 2026 · Status: accepted; backend part superseded by ADR 0005 (Django)

**Context:** Web, admin, API and workers share types, validation and design tokens. The team is small.

**Decision:**
- One repository with pnpm workspaces and Turborepo.
- Next.js (App Router) for `apps/web` and `apps/admin`.
- NestJS modular monolith for `apps/api` and `apps/worker`.
- PostgreSQL with PostGIS, using Drizzle ORM.
- Shared code in `packages/` (ui, contracts, i18n, config, testing).

The full table with alternatives is `MASTER_PLAN.md` §7.

**Consequences:** One schema change updates every consumer at compile time. CI must use Turborepo caching to stay fast. Module boundaries inside the API must be enforced by review and lint rules, because one codebase makes shortcuts easy.
