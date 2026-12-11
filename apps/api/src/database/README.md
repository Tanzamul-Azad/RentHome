# apps/api/src/database

Drizzle ORM schema, SQL migrations and seeds for PostgreSQL 16 with PostGIS, pg_trgm and pgvector.

Rules: migrations are expand-only in production (add, backfill, then remove in a later release). Seeds use synthetic data only.
Conventions are in `docs/MASTER_PLAN.md` §8.
