# apps/api: Django backend

One Django project serving the REST API (`/v1`, OpenAPI 3.1), the API behind the admin console, Django Admin for repairs, and background jobs (Celery).
Each folder in `modules/` is a Django app with a strict boundary (see `docs/ARCHITECTURE.md`).

```
apps/api/
  pyproject.toml        dependencies and tool config (uv, ruff, mypy, pytest); uv.lock pins them
  Dockerfile            the image (GeoDjango needs GDAL, GEOS and PROJ)
  manage.py
  config/               settings (base, dev, test, prod), urls, asgi/wsgi
  common/               problem+json errors, health check, domain events, Idempotency-Key, CSRF
  modules/<name>/       one Django app per module, each with its own README
  seed/                 synthetic sample data for development
```

**Run it** with Docker, or on Windows without it (`pnpm api`, see `infra/local/README.md`):
```
docker compose -f infra/docker/compose.yaml up -d                 # PostGIS + API on http://localhost:8000
docker compose -f infra/docker/compose.yaml exec api python manage.py seed_sample
docker compose -f infra/docker/compose.yaml exec api python manage.py make_admin you@example.com   # after you signed in on the site once
```
Migrations run when the API container starts. The source folder is mounted, so edits reload. After a deploy that changes what search stores, run `manage.py rebuild_search`.

The stack runs PostGIS, Redis, the API, a Celery `worker` (SMS, email, alerts) and `beat` (the schedule). Locally, sign-in codes are written to the worker's log and every code is `123456` (`AUTH_TEST_CODE`, which a system check refuses with `DEBUG` off).

**Sample people** (`seed/sample-accounts.json`, all synthetic: common Bangladeshi names, `example.com` addresses; the shared development password is in that file):
- 12 renters (students at East West, BRAC, UIU, IUB and Dhaka University; bank, hospital and call-centre workers) with sign-up answers, saved places and alerts. `returning@example.com` is the browser tests' returning account.
- 31 owners, managers and tenants who list the 57 sample places; one person may list several.
- Staff, made only with `DEBUG` on: `reviewer@example.com` (Reviewer role), `support@example.com` (Support role) and `admin@example.com` (superuser).
- 4 reports, open and decided.

To start over, remove the database volume (`docker compose -f infra/docker/compose.yaml down -v`), then migrate and seed again. `manage.py flush` also empties the pilot areas, which a migration loads; after a flush run `migrate geo 0001`, `migrate` and `rebuild_search`.

**Background jobs** (Celery, `config/celery.py`): SMS and email are queued when the request's transaction commits and retried with back-off if the gateway is down. Beat runs new-match alerts every 10 minutes and the nightly clean-up (idempotency keys after 24 h, expired sessions, sign-in codes after a day, the security log after 180 days). Without `REDIS_URL` (tests) jobs run inside the request. `manage.py send_alerts` and `purge_idempotency_keys` still run a job by hand.

**Security:**
- Passwords: Argon2id. Ten wrong passwords for one account in 15 minutes lock password sign-in for the rest of the window; codes still work.
- Every sign-in, failure, lock, sign-out, suspension and deletion goes to the security log (`SecurityEvent`) with only a network prefix (/24 or /48) and the browser name.
- Staff roles are Django groups kept in step after every migrate (`modules/identity/roles.py`): **Reviewer** decides places and complaints; **Support** answers questions, reads stories, looks up people and suspends or restores them; **Finance** keeps the money book; an admin does everything and gives the roles, in the console. Every staff action is written in a log that the database refuses to change (`modules/audit`). A suspended account is signed out, cannot sign in, and its places leave search.
- `DELETE /v1/me` erases the person's contact details, names, preferences, saved places and alerts.
- Production (`config/settings/prod.py`) requires `REDIS_URL`, uses `__Host-` cookies, HSTS, `DENY` framing and a 5-second statement timeout; `ADMIN_PATH` moves the staff console and `NUM_PROXIES` says how many proxies to trust for client addresses.

**Scaling:**
- Public search answers (`/v1/listings`, `/summary`, `/count`, detail) are cached in Redis for `SEARCH_CACHE_SECONDS` (30) and sent with `Cache-Control: public` for CDNs. Any change to the projection gives the cache a new version when it commits, so no answer outlives a change.
- `DATABASE_REPLICA_URL` sends search reads to a read replica (`common/db_router.py`); everything else uses the primary.
- Sessions use Redis in front of the database (`cached_db`), and rate limits are shared by every API server through Redis.

**Check it** (what CI runs):
```
docker compose -f infra/docker/compose.yaml run --rm api sh -c "ruff format --check . && ruff check . && mypy . && python manage.py makemigrations --check --dry-run && python manage.py spectacular --validate --fail-on-warn --file /tmp/openapi.json && pytest"
```

**Endpoints so far:**
- Public: `GET /v1/health`, `/v1/areas`, `/v1/listings` (search), `/v1/listings/summary` (map markers, oldest confirmation, counts without each filter), `/v1/listings/count` (how many places a search finds, for the filter sheet), `/v1/listings/{id}` (detail), `/v1/listings/details?ids=` (several, for a saved list).
- Sign-in (identity): `GET /v1/auth/session` (also sets the `csrftoken` cookie), `POST /v1/auth/otp/request`, `/v1/auth/otp/verify`, `/v1/auth/password`, `GET /v1/auth/methods` (the ways in that are set up), `POST /v1/auth/social/google` and its `/callback` (ADR 0014), `/v1/auth/signout`, `/v1/me/profile`, `/v1/me/preferences`.
- The renter's lists (discovery): `GET /v1/me/saved`, `PUT`/`DELETE /v1/me/saved/{id}`, `GET`/`POST /v1/me/alerts`.
- Reports and questions (trust): `POST /v1/reports`, `POST /v1/questions`.
- The admin console (ADR 0017), each behind one permission: `GET /v1/staff/overview`, `/pilot`, `/places`, `/directory`, `/reports`, `/questions`, `/stories`, `/people`, `/sign-ins`, `/money` (and `/money/export`), `/log`, with the actions under them.
- Feedback (reputation): `GET /v1/stories` (public, first names only), `GET`/`POST`/`DELETE /v1/me/story`. Staff read a story in the console before it shows.
- `/schema/` (OpenAPI 3.1), `/admin/`.

Every POST, PUT and DELETE needs an `Idempotency-Key` and the CSRF token (`X-CSRFToken`). SMS is sent only when `SMS_BACKEND` names a gateway (`console` in development); until the founder picks one, phone codes answer 503 `SMS_UNAVAILABLE` in production. Email goes through `EMAIL_URL` (SMTP).

**Sample data:** the places in `seed/sample-listings.json` and the people, reports and stories in `seed/sample-accounts.json` are the only sample content in the repository; the site reads them from the database like any other place. A web unit test (`sample-seed.test.ts`) checks the file against the contract. `seed_sample` (in `common/management/commands`, loading through each module's services) shifts every time to today and refuses to run with `DEBUG` off unless given `--allow-production`, which also skips staff accounts.

**Stack:**
- Python 3.13
- Django 5.2 LTS + Django REST Framework, with drf-spectacular (OpenAPI)
- GeoDjango on PostgreSQL 16 with PostGIS and pg_trgm
- Celery + Redis for jobs, schedules, the shared cache and rate limits
- Argon2 (argon2-cffi) for password hashing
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

**Status:** `geo`, `inventory`, `verification`, `discovery` (search, detail, saved places, alerts), `identity` (accounts, codes, sessions), `notifications` (SMS and email with a delivery log), `trust` (reports, questions, the console), `reputation` (feedback), `audit` (the log) and `commerce` (the money book) are built. Next: the lister's own listings and drafts, then availability. See `docs/STATUS.md`.
