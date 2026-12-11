# apps/api: Django backend

One Django project serving the REST API (`/v1`, OpenAPI 3.1), the staff console (Django Admin), and background jobs (Celery).
Each folder in `modules/` is a Django app with a strict boundary (see `docs/ARCHITECTURE.md`).

```
apps/api/
  pyproject.toml        dependencies and tool config (uv, ruff, mypy, pytest)        (to add)
  manage.py                                                                          (to add)
  config/               settings (base, dev, test, prod), urls, celery, asgi/wsgi
  common/               auth and permission classes, idempotency, problem+json errors, pagination
  modules/<name>/       one Django app per module, each with its own README
```

**Stack:**
- Python 3.13
- Django 5 + Django REST Framework, with drf-spectacular (OpenAPI)
- GeoDjango on PostgreSQL 16 with PostGIS and pg_trgm
- Celery + Redis for jobs and schedules
- Django Channels for chat (later)
- django-storages (S3/R2)
- Pillow
- Tooling: uv, ruff, mypy with django-stubs, pytest-django

**Rules every module follows:**
- **Boundaries:**
  - Each module owns its models and migrations.
  - Another module calls it only through its `services.py` functions or listens to its domain events.
  - Never import another module's models to query or write them.
- **Public serializers** list their fields explicitly. Never use `fields = "__all__"`. Search reads only the public projection.
- **Writes:**
  - Every POST that creates or changes state requires an `Idempotency-Key`.
  - Writes carry `expectedVersion`; a stale write returns `409 VERSION_CONFLICT`.
- **Events** go through the transactional outbox table, in the same database transaction as the change. Celery publishes them.
- **Errors** are RFC 9457 `application/problem+json` with a stable `code`.
- **Jobs** are idempotent and carry the version of the entity they were created for.
- **Typing:** typed Python, with `mypy --strict` on new code.
- **Seeds and tests** use synthetic data only.

**The frontend contract:** drf-spectacular generates `openapi.json`. `packages/contracts` generates the TypeScript types and client from it, so web types never drift from the API.

**Status:** after the frontend pages. Order: identity, geo, inventory, availability, discovery, messaging.
