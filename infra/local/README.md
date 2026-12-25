# infra/local

The API on Windows without Docker, for a machine that is short of memory or busy with something else. It is the same
Django code on PostgreSQL 16 with PostGIS. The two programs are unpacked into one folder: nothing is installed in
Windows, nothing starts with the computer, and no administrator rights are needed.

```powershell
pnpm api:setup     # once: downloads about 410 MB, then makes the database with the sample people and places
pnpm api           # http://localhost:8000; Ctrl+C stops the API and the database
```

| Command                     | What                                                                                                  |
| --------------------------- | ----------------------------------------------------------------------------------------------------- |
| `pnpm api:jobs`             | The API with the background worker and its schedule. Needs Redis, or Memurai on Windows, on port 6379 |
| `pnpm api:test`             | The API for the browser tests: a new database with only the sample data, made afresh on each start    |
| `pnpm api:stop`             | Stops the database, if a window was closed without Ctrl+C                                             |
| `pnpm api:check`            | What CI runs: format, lint, types, migrations, schema, tests                                          |
| `pnpm api:manage <command>` | Any `manage.py` command, for example `pnpm api:manage make_admin <email>`                             |

- **Needs:** Windows 10 or later, Node 22, [uv](https://docs.astral.sh/uv/) and about 1.5 GB free while it unpacks (550 MB after).
- **Where:** a `bharaghor-local` folder on the drive that holds the repository, or wherever `BHARAGHOR_LOCAL` points.
  It holds the database, uploaded photos and `postgres.log`. Delete the folder to undo everything or to start over.
- **Database:** `127.0.0.1:5433`, user, password and name `renthome`. The port differs from Docker's, so both can exist.
- **Redis:** used for the cache when it answers on port 6379 (database 5, so other projects keep theirs). Without it the
  cache is in memory. `pnpm api` runs background jobs inside the request, so sign-in codes appear in its window.
- **Production and CI** still use the Docker image (`apps/api/Dockerfile`). PostGIS is 3.7 here and 3.5 there, so CI has the last word.
