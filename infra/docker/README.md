# infra/docker

Working on Windows without Docker? Use [`infra/local`](../local/README.md) instead.

`compose.yaml` runs the local stack: PostgreSQL 16 with PostGIS, and the API (built from `apps/api/Dockerfile`, source mounted, migrations on start).

```
docker compose -f infra/docker/compose.yaml up -d
docker compose -f infra/docker/compose.yaml exec api python manage.py seed_sample
```

CI uses the same file for the API checks. Every value in it is for local development with synthetic data; none is a real secret.
The stack also runs Redis, a Celery worker and the scheduler. Uploaded photos stay in a local folder.
