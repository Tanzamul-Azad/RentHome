# PostgreSQL 16 with PostGIS. Built from the official image because postgis/postgis has no ARM
# build, and the free server (docs/DEPLOY_FREE.md) is ARM.
FROM postgres:16-bookworm
RUN apt-get update \
  && apt-get install -y --no-install-recommends postgresql-16-postgis-3 \
  && rm -rf /var/lib/apt/lists/*
