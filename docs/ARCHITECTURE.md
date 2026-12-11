# Architecture and folder map

Summary of `MASTER_PLAN.md` §6, §7, §15 and §16 as it applies to this repository.

## Folder map

| Path | What lives there | Status |
|---|---|---|
| `apps/web` | Next.js PWA: public pages (SSR/ISR), renter and lister workspaces | next |
| `apps/admin` | Next.js staff console on its own domain | later |
| `apps/api` | NestJS modular monolith: REST `/v1` + Socket.IO gateway | later |
| `apps/api/src/modules/*` | One folder per backend module (15 modules, each with a README) | planned |
| `apps/worker` | BullMQ processors and schedulers | later |
| `packages/ui` | Design tokens, Tailwind preset, components | next |
| `packages/contracts` | Zod schemas, enums, generated API client | next |
| `packages/i18n` | bn/en messages and formatters | next |
| `packages/config` | tsconfig, ESLint, Prettier | started |
| `packages/testing` | Factories and test fixtures (synthetic data) | later |
| `services/ml` | Python ML service | Phase 3 |
| `evals` | AI golden sets | with the first AI feature |
| `infra/docker`, `infra/terraform` | Local stack and environments | later |
| `prototype` | Static HTML design reference for the landing | active |
| `docs` | Plan, requirements, design, ADRs, runbooks | active |
| `.claude/skills` | Project skills for AI agents | active |
| `.github` | PR and issue templates, CODEOWNERS, CI (later) | started |

## Dependency rules

```
apps/*  ──▶  packages/*        (allowed)
packages/ui  ──▶  packages/i18n, packages/contracts (types only)
packages/*  ──▶  apps/*         (never)
apps/web  ──▶  apps/api         (only over HTTP, through the generated client in packages/contracts)
module A  ──▶  module B         (only through B's exported service or its domain events)
```

## Runtime shape

```
Browser (PWA, bn/en) ─▶ Cloudflare (CDN, WAF) ─▶ apps/api (NestJS) ─▶ PostgreSQL + PostGIS
                                                │                  └▶ Redis (cache, rate limits, queues)
                                                └▶ outbox ─▶ apps/worker ─▶ SMS, email, push, media, AI, search sync
```

## Patterns that every change must respect

- **Public projection:** search and public pages read only `discoverable_units`: allowlisted fields of units that are approved, available, under valid authority and confirmed within the window.
- **Transactional outbox:** a change and its event commit together.
- **Idempotency keys** on every state-changing POST; **optimistic concurrency** with `expectedVersion`.
- **Monotonic jobs:** a job carries the version it was created for.
- **Errors** are RFC 9457 problem+json with stable codes.

## Stack

| Layer | Choice |
|---|---|
| Language | TypeScript end to end (Python only for ML later) |
| Monorepo | pnpm workspaces and Turborepo |
| Web | Next.js App Router, React, Tailwind CSS, shadcn/ui (Radix), next-intl, TanStack Query, React Hook Form + Zod, Serwist (PWA) |
| Maps | MapLibre GL with OSM or Barikoi |
| API | NestJS, REST + OpenAPI 3.1, Socket.IO |
| Data | PostgreSQL 16 + PostGIS, pg_trgm, pgvector; Drizzle ORM |
| Jobs | Redis + BullMQ |
| Storage | S3-compatible: private evidence bucket, public media via CDN |
| Observability | Sentry, OpenTelemetry, PostHog (analytics and flags) |

Full reasoning and alternatives: `MASTER_PLAN.md` §7.
