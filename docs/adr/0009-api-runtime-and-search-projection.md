# ADR 0009: The API runs in Docker everywhere; search reads a projection kept by in-process events

Date: 13 Dec 2026 · Status: accepted

**Context:** GeoDjango needs GDAL, GEOS and PROJ, which are hard to install on Windows and differ between machines. The master plan (§6.3) requires search to read only a public projection (`discoverable_units`) maintained in the same transaction as each change, and modules must not import each other's models.

**Decision:**
- **Runtime:** the API, its tests and its type checks run in one Docker image (`apps/api/Dockerfile`, Debian trixie for GDAL 3.10) on every machine and in CI. Django 5.2 LTS, dependencies pinned by `uv.lock`.
- **Projection:** `discovery` owns `discoverable_units`. Inventory and verification publish "this listing changed" through `common/events.py`; discovery's handler rewrites or removes the row synchronously, inside the same transaction. Freshness (the confirmation window) is applied when searching, since it changes with time alone.
- **Boundaries in the schema:** modules refer to each other by public ids (a listing's `public_id`, a block's slug), never by foreign keys into another module's tables.

**Consequences:**
- One command gives the same stack everywhere; local Python is not needed for the API.
- A projection row can never disagree with a committed change. Work that leaves the process (SMS, email, search sync to another engine) still needs the transactional outbox and Celery, to be added with the first such job.
- Cross-module integrity is checked in services, not by the database; a removed block hides its listings from search instead of failing a delete.
