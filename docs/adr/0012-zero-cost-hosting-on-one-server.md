# ADR 0012: Zero-cost hosting on one server for the pilot

Date: 14 Dec 2026 · Status: proposed (the founder asked for no hosting cost; the account sign-up is theirs)

**Context:** The founder wants the pilot hosted and deployed without spending money. The stack needs PostGIS, Redis, a Celery worker and beat, the Django API and the Next.js site. Free tiers that sleep (Render), expire (Render's free Postgres), forbid commercial use (Vercel Hobby) or cap CPU per request (Cloudflare Workers) do not fit a site whose promise is "current". Options and sources are in `docs/DEPLOY_FREE.md`.

**Decision:**
- Run the whole stack with Docker Compose (`infra/deploy/compose.prod.yaml`) on one Oracle Cloud Always Free ARM server, region Singapore, with Caddy for automatic HTTPS.
- Static files are collected into the API image and served by Caddy, so no new Python package (whitenoise) is needed.
- Free services around it: a DuckDNS name until a domain is bought, Cloudflare (DNS, Turnstile, R2 for photos and backups), Brevo for email. SMS stays off (`SMS_BACKEND=disabled`): people sign in by email until a paid gateway is chosen.
- Deploys are manual from GitHub Actions over SSH (`.github/workflows/deploy.yml`).
- Fallback if Oracle has no capacity: Google Cloud's free e2-micro with Neon (PostGIS) and a free Upstash Redis, without Celery.

**Consequences:**
- One server is a single point of failure, and the database backup is ours to run (a nightly dump to R2, not built yet).
- The free tier can change or reclaim idle servers; the plan is portable to any VPS because it is plain Compose.
- A real domain (about USD 10 a year) and an SMS gateway are the only costs left, both optional for the pilot.
