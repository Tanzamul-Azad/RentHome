# ADR 0005: Django backend instead of NestJS

Date: 11 Dec 2026 · Status: accepted · Supersedes the backend part of ADR 0002

**Context:** ADR 0002 chose NestJS so web and API could share TypeScript types. The founder will learn and maintain the backend in Django, and the ML work planned for Phase 3 is in Python anyway.

**Decision:**
- **Backend:** Django 5 + Django REST Framework in `apps/api`, on PostgreSQL 16 with PostGIS (GeoDjango) and pg_trgm.
- **Jobs:** Celery + Redis for background jobs and schedules.
- **Staff console:** Django Admin first.
- **Chat:** Django Channels, later.
- **Type sharing:** OpenAPI. drf-spectacular generates the schema; `packages/contracts` generates the TypeScript types and client from it.
- **Unchanged:** the 15 backend modules become 15 Django apps; the module boundaries, outbox, idempotency, versioning and public-projection rules stay the same.
- **Removed:** `apps/worker` (Celery runs from the same Django codebase) and `apps/admin`. A separate Next.js staff console is added only if Django Admin stops being enough.

**Consequences:**
- **Upside:** a backend the founder can maintain; Django Admin gives the review console early; GeoDjango is strong for area search; one language with the ML service.
- **Cost:** two languages in the repo. Type safety across the boundary depends on regenerating `packages/contracts` whenever the API changes, so CI checks the generated client is up to date.
- **Tooling:** the backend uses uv, ruff, mypy (django-stubs) and pytest-django instead of the TypeScript tooling.
