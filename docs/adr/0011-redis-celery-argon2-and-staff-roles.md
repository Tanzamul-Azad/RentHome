# ADR 0011: Redis, Celery and Argon2; staff roles as Django groups

Date: 14 Dec 2026 · Status: accepted (the founder approved the packages on 14 Dec 2026)

**Context:** ADR 0010 kept sign-in on Django alone and sent messages inside the request. To run several API servers, keep rate limits and sessions shared, send SMS without slowing sign-in, and decide reports with named staff, the API needs a shared store, a job queue and roles. The founder approved argon2-cffi, redis and celery; whitenoise and psycopg's pool were not approved yet.

**Decision:**
- **Redis** (`REDIS_URL`) holds Django's cache (rate limits, cached public search answers, sessions in front of the database) and is the Celery broker. Production refuses to start without it.
- **Celery** runs SMS, email, alerts and clean-up. Jobs are queued on commit (`common/jobs.py`); without a broker they run in the request, so tests and a bare machine still work.
- **Argon2id** hashes passwords; older hashes are upgraded at the next sign-in.
- **Roles** are Django groups (Reviewer, Support) rebuilt after every migrate from `modules/identity/roles.py`; staff APIs check one Django permission each (`common/permissions.py`).
- **Search cache** entries are versioned by the projection: a committed change gives a new version, so cached answers never outlive a change.

**Consequences:**
- The local stack has three more services (redis, worker, beat).
- The production image (gunicorn is already a dependency), static files and connection pooling wait for a hosting choice and the founder's approval.
- ADR 0010's notes about sending inside the request and Django's default hasher no longer apply.
