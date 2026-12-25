# Architecture and folder map

Based on `MASTER_PLAN.md` §6, §7, §15 and §16, with the backend changed to Django (ADR 0005).

## Folder map

| Path | What lives there | Status |
|---|---|---|
| `apps/web` | Next.js 16 PWA: public pages (SSR/ISR), renter and lister workspaces, the landing page | in progress |
| `apps/api` | Django project: REST API `/v1`, Django Admin (repairs), Celery jobs | after the frontend pages |
| `apps/api/modules/*` | One Django app per backend module (15, each with a README) | planned |
| `packages/ui` | Design tokens, Tailwind theme, React components | in progress |
| `packages/contracts` | TypeScript types and API client generated from the API's OpenAPI; sample data until the API exists | in progress |
| `packages/i18n` | bn/en messages and formatters | in progress |
| `packages/config` | Shared TypeScript config | started |
| `packages/testing` | Test factories and fixtures (synthetic data) | later |
| `services/ml` | Python ML service | Phase 3 |
| `evals` | AI golden sets | with the first AI feature |
| `infra/docker`, `infra/terraform` | Local stack and environments | later |
| `prototype` | Static HTML landing: the design reference | reference |
| `docs` | Plan, requirements, design, ADRs, runbooks | active |
| `.claude/skills` | Project skills for AI agents | active |
| `.github` | PR and issue templates, CODEOWNERS, CI (later) | started |

## Dependency rules

```
apps/web     ──▶  packages/*                      (allowed)
packages/ui  ──▶  packages/i18n                   (allowed)
packages/*   ──▶  apps/*                          (never)
apps/web     ──▶  apps/api                        (only over HTTP, through the client in packages/contracts)
module A     ──▶  module B                        (only through B's services.py or its domain events)
```

## Runtime shape

```
Browser (PWA, bn/en) ─▶ Cloudflare (CDN, WAF) ─▶ Next.js (apps/web) ─▶ Django API (apps/api) ─▶ PostgreSQL + PostGIS
                                                                            │                └▶ Redis
                                                                            └▶ outbox ─▶ Celery ─▶ SMS, email, push, media, AI
```

## Patterns that every change must respect

- **Public projection:** search and public pages read only allowlisted fields of units that are approved, available, under valid authority and confirmed within the window.
- **Transactional outbox:** a change and its event commit in the same transaction.
- **Idempotency keys** on every state-changing POST; **optimistic concurrency** with `expectedVersion`.
- **Monotonic jobs:** a job carries the version it was created for.
- **Errors** are RFC 9457 problem+json with stable codes.

## Stack

| Layer | Choice |
|---|---|
| Web | Next.js 16 (App Router, Cache Components), React 19, TypeScript, Tailwind CSS 4, Zod; i18n with built-in dictionaries (`packages/i18n` + `next/root-params`); shadcn/ui (Radix), TanStack Query and React Hook Form when a page needs them |
| Landing motion | GSAP (ScrollTrigger, SplitText), Lenis, Three.js, MapLibre GL: the same as the prototype |
| App motion | Motion (Framer Motion) for calm micro-interactions |
| Backend | Django 5 + Django REST Framework, drf-spectacular (OpenAPI 3.1), GeoDjango |
| Data | PostgreSQL 16 + PostGIS, pg_trgm (pgvector later) |
| Jobs | Celery + Redis (Celery beat for schedules) |
| Realtime | Django Channels (later) |
| Admin console | `/[lang]/admin` in `apps/web` over `/v1/staff/*` (ADR 0017); Django Admin for repairs |
| Storage | S3-compatible (Cloudflare R2): private evidence bucket, public media via CDN |
| Observability | Sentry, PostHog (analytics and feature flags) |
| Tooling | pnpm + Turborepo (JS); uv, ruff, mypy, pytest-django (Python); Docker; GitHub Actions |

Decisions and alternatives: `docs/adr/`, `MASTER_PLAN.md` §7.
