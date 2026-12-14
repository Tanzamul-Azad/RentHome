# apps/api: Django backend

One Django project serving the REST API (`/v1`, OpenAPI 3.1), the staff console (Django Admin), and background jobs (Celery).
Each folder in `modules/` is a Django app with a strict boundary (see `docs/ARCHITECTURE.md`).

```
apps/api/
  pyproject.toml        dependencies and tool config (uv, ruff, mypy, pytest); uv.lock pins them
  Dockerfile            the image (GeoDjango needs GDAL, GEOS and PROJ, so it runs in Docker everywhere)
  manage.py
  config/               settings (base, dev, test, prod), urls, asgi/wsgi
  common/               problem+json errors, health check, domain events, Idempotency-Key, CSRF
  modules/<name>/       one Django app per module, each with its own README
  seed/                 synthetic sample data (exported from packages/contracts fixtures)
```

**Run it:**
```
docker compose -f infra/docker/compose.yaml up -d                 # PostGIS + API on http://localhost:8000
docker compose -f infra/docker/compose.yaml exec api python manage.py seed_sample
docker compose -f infra/docker/compose.yaml exec api python manage.py createsuperuser   # for /admin/
```
Migrations run when the API container starts. The source folder is mounted, so edits reload. After a deploy that changes what search stores, run `manage.py rebuild_search`.

Locally, sign-in codes are written to the API log and every code is `123456` (`AUTH_TEST_CODE`, which a system check refuses with `DEBUG` off). `seed_sample` also creates the synthetic returning account (`seed/sample-accounts.json`).

**Scheduled jobs** (cron or the host's scheduler until Celery arrives):
- `manage.py send_alerts` every 10 minutes: new-match alerts, instant ones at once and daily ones once a day.
- `manage.py purge_idempotency_keys` daily.

**Check it** (what CI runs):
```
docker compose -f infra/docker/compose.yaml run --rm api sh -c "ruff format --check . && ruff check . && mypy . && python manage.py makemigrations --check --dry-run && python manage.py spectacular --validate --fail-on-warn --file /tmp/openapi.json && pytest"
```

**Endpoints so far:**
- Public: `GET /v1/health`, `/v1/areas`, `/v1/listings` (search), `/v1/listings/summary` (map markers, oldest confirmation, counts without each filter), `/v1/listings/facets` (anonymous rows for the filter sheet's counts), `/v1/listings/{id}` (detail), `/v1/listings/details?ids=` (several, for a saved list).
- Sign-in (identity): `GET /v1/auth/session` (also sets the `csrftoken` cookie), `POST /v1/auth/otp/request`, `/v1/auth/otp/verify`, `/v1/auth/password`, `/v1/auth/social/{provider}` (503 `PROVIDER_FAILED` until Google and Facebook apps exist), `/v1/auth/signout`, `/v1/me/profile`, `/v1/me/preferences`.
- The renter's lists (discovery): `GET /v1/me/saved`, `PUT`/`DELETE /v1/me/saved/{id}`, `GET`/`POST /v1/me/alerts`.
- Reports (trust): `POST /v1/reports`, decided by staff in Django Admin.
- `/schema/` (OpenAPI 3.1), `/admin/`.

Every POST, PUT and DELETE needs an `Idempotency-Key` and the CSRF token (`X-CSRFToken`). SMS is sent only when `SMS_BACKEND` names a gateway (`console` in development); until the founder picks one, phone codes answer 503 `SMS_UNAVAILABLE` in production. Email goes through `EMAIL_URL` (SMTP).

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

**Status:** `geo`, `inventory`, `verification`, `discovery` (search, detail, saved places, alerts), `identity` (accounts, codes, sessions), `notifications` (SMS and email with a delivery log) and `trust` (reports) are built. Next: the lister's own listings and drafts, then availability. See `docs/STATUS.md`.
