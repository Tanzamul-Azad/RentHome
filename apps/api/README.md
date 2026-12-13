# apps/api: Django backend

One Django project serving the REST API (`/v1`, OpenAPI 3.1), the staff console (Django Admin), and background jobs (Celery).
Each folder in `modules/` is a Django app with a strict boundary (see `docs/ARCHITECTURE.md`).

```
apps/api/
  pyproject.toml        dependencies and tool config (uv, ruff, mypy, pytest); uv.lock pins them
  Dockerfile            the image (GeoDjango needs GDAL, GEOS and PROJ, so it runs in Docker everywhere)
  manage.py
  config/               settings (base, dev, test, prod), urls, asgi/wsgi
  common/               problem+json errors, health check, domain events
  modules/<name>/       one Django app per module, each with its own README
  seed/                 synthetic sample data (exported from packages/contracts fixtures)
```

**Run it:**
```
docker compose -f infra/docker/compose.yaml up -d                 # PostGIS + API on http://localhost:8000
docker compose -f infra/docker/compose.yaml exec api python manage.py seed_sample
docker compose -f infra/docker/compose.yaml exec api python manage.py createsuperuser   # for /admin/
```
Migrations run when the API container starts. The source folder is mounted, so edits reload.

**Check it** (what CI runs):
```
docker compose -f infra/docker/compose.yaml run --rm api sh -c "ruff format --check . && ruff check . && mypy . && python manage.py makemigrations --check --dry-run && python manage.py spectacular --validate --fail-on-warn --file /tmp/openapi.json && pytest"
```

**Endpoints so far:** `GET /v1/health`, `GET /v1/areas`, `GET /v1/listings` (search), `GET /v1/listings/summary` (map markers, oldest confirmation, counts without each filter), `GET /v1/listings/facets` (anonymous rows for the filter sheet's counts), `/schema/` (OpenAPI 3.1), `/admin/`.

**Sample data:** `seed/sample-listings.json` is written by `apps/web/src/features/search/api-seed.test.ts` from the contracts fixtures (run `pnpm --filter @renthome/web exec vitest -u` after changing them); CI fails if the two drift apart. `seed_sample` shifts every time to today and refuses to run with `DEBUG` off unless given `--allow-production`.

**Stack:**
- Python 3.13
- Django 5.2 LTS + Django REST Framework, with drf-spectacular (OpenAPI)
- GeoDjango on PostgreSQL 16 with PostGIS and pg_trgm
- Celery + Redis for jobs and schedules (with the first background job)
- Django Channels for chat (later)
- django-storages (S3/R2) and Pillow (with photo uploads)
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
- **Events:** today `common/events.py` delivers them in-process, inside the caller's transaction (ADR 0009); work that leaves the process (SMS, email) will go through the transactional outbox table and Celery.
- **Errors** are RFC 9457 `application/problem+json` with a stable `code`.
- **Jobs** are idempotent and carry the version of the entity they were created for.
- **Typing:** typed Python, with `mypy --strict` on new code.
- **Seeds and tests** use synthetic data only.

**The frontend contract:** drf-spectacular generates `openapi.json`. `packages/contracts` generates the TypeScript types and client from it, so web types never drift from the API.

**Status:** `geo`, `inventory`, `verification` and `discovery` are built (search over the public projection). Next: identity, then saved places and alerts, listing detail, availability. See `docs/STATUS.md`.
