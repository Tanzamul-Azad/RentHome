# infra/docker

`compose.yaml` runs the local stack: PostgreSQL 16 with PostGIS, and the API (built from `apps/api/Dockerfile`, source mounted, migrations on start).

```
docker compose -f infra/docker/compose.yaml up -d
docker compose -f infra/docker/compose.yaml exec api python manage.py seed_sample
```

CI uses the same file for the API checks. Every value in it is for local development with synthetic data; none is a real secret.
Services are added when code first needs them: Redis with Celery, MinIO with photo uploads, Mailpit and a mock SMS provider with sign-in.
