# infra/docker

Dockerfiles and the local `compose.yaml` (to add): PostgreSQL + PostGIS, Redis, MinIO (S3), Mailpit, and a mock SMS provider.
Goal: `docker compose up` then `pnpm dev` gives a working local stack with synthetic data.
