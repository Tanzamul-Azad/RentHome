# Hosting the pilot for 0 taka

Decided 14 Dec 2026: the founder wants no hosting or deploy cost. This is the plan, with the
trade-offs, and the steps a teammate follows. Free tiers change: check each provider's page on the
day you sign up (sources at the end, checked 14 Dec 2026).

## The choice

**Plan A (recommended): one Oracle Cloud "Always Free" ARM server runs everything.**
The whole stack is already in Docker (`infra/deploy/compose.prod.yaml`): Caddy (automatic HTTPS),
the Next.js site, the Django API, Celery worker and beat, PostGIS and Redis. One server means no
cold starts, background jobs work, and the database is ours.

| Piece                         | Free service                                    | Limit to know                                                                                                                                                                                                                                                                                                                                           |
| ----------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Server                        | Oracle Cloud Always Free, Ampere A1 (ARM)       | Reported 2026 cap of 2 OCPU / 12 GB RAM (was 4 / 24): plenty for the pilot. A card is asked for identity (one that needs no PIN), with a small temporary hold; it is not charged unless the account is upgraded. The server must be in the home region. An idle one (for 7 days: processor, network and, on A1, memory all under 20%) can be reclaimed. |
| HTTPS                         | Caddy + Let's Encrypt                           | Free, automatic renewal.                                                                                                                                                                                                                                                                                                                                |
| Address                       | DuckDNS subdomain (`findspace.duckdns.org`)     | Free. A real domain is the only thing that costs money (about USD 10 a year for .com); buy it when ready, nothing else changes.                                                                                                                                                                                                                         |
| DNS, CDN, bot check           | Cloudflare Free (with a real domain), Turnstile | Free.                                                                                                                                                                                                                                                                                                                                                   |
| Photos and backups            | Cloudflare R2                                   | 10 GB storage, free egress. Nightly database dump goes here too.                                                                                                                                                                                                                                                                                        |
| Email (sign-in codes, alerts) | Brevo free SMTP                                 | 300 emails a day.                                                                                                                                                                                                                                                                                                                                       |
| SMS                           | none is free                                    | Keep `SMS_BACKEND=disabled`: people sign in by email until a paid gateway is chosen.                                                                                                                                                                                                                                                                    |
| CI                            | GitHub Actions                                  | Free for public repositories; a private one gets a monthly minute allowance.                                                                                                                                                                                                                                                                            |

**Without a card (checked 26 Dec 2026): Azure for Students**, for a full-time university student of
18 or more with a university email address. It gives 100 dollars of credit for a year, again each
year while a student, and asks for no card. When the credit ends the server is switched off, not
billed. The same two scripts run there: Ubuntu 24.04, size `B2pls v2` (ARM, 2 processors, 4 GB),
region Central India, ports 80 and 443 open. Azure's public price list has that size at 16 to 23
dollars a month there, before the disk and the public address, so the credit lasts about three to
five months. The sizes that are free by the hour have 1 GB of memory, too little for the whole
stack. Azure's pages do not name Bangladesh either way; the sign-up shows it.

**Plan B, if neither works:** Google Cloud's free e2-micro
(1 GB RAM, US regions only) is too small for the whole stack. Split it instead: the API on the
e2-micro with Celery off, the database on Neon Free (PostGIS is available, 100 compute-hours a
month, 0.5 to 1 GB), Redis on a free Upstash database. Slower for Bangladesh (US region) and
alerts by email would need a scheduled job instead of Celery beat.

**Not recommended:**

- Vercel Hobby for the site: its terms allow personal, non-commercial use only.
- Render free: the API sleeps after 15 minutes (about a minute to wake), and the free Postgres is
  deleted 30 days after it is made.
- Cloudflare alone, checked on 26 Dec 2026. The site needs two things running: the Next.js server and
  the API with its database.
  - The API cannot run there for free: [Containers](https://developers.cloudflare.com/containers/pricing/)
    are only on the paid plan (5 dollars a month), and they do not include PostGIS or Redis.
  - The Next.js server could run on Workers, at a `*.workers.dev` address, through
    [OpenNext](https://opennext.js.org/cloudflare) or vinext. The free plan allows
    [10 ms of CPU a request](https://developers.cloudflare.com/workers/platform/limits/), which is
    little for pages rendered on the server; this has not been measured with our pages.
  - [Pages](https://developers.cloudflare.com/pages/framework-guides/nextjs/) (`*.pages.dev`) is meant
    for static exports, and search, sign-in and messages are not static.

## Steps (Plan A)

Only the founder signs up for accounts and enters card or identity details. Secrets go into the
server's `infra/deploy/.env` or GitHub's secret settings, never into chat, issues or commits.

1. **Oracle account:** sign up at oracle.com/cloud/free, home region **Singapore** (close to Dhaka;
   it cannot be changed later, and the free server must be in it).
2. **Server:** Compute → Instances → Create. Image: Ubuntu 24.04. Shape: Ampere `VM.Standard.A1.Flex`,
   2 OCPU, 12 GB. Let Oracle make the SSH key and save the private one: it is shown once. In the
   subnet's security list, open TCP 80 and 443 (and UDP 443) for `0.0.0.0/0`. "Out of host capacity"
   is a temporary lack of free servers there: try another availability domain, or again later.
3. **Address:** make a free DuckDNS subdomain and point it at the server's public IP.
4. **On the server** (as the `ubuntu` user): Docker, swap for the build, the firewall and the code.
   ```sh
   curl -fsSL https://raw.githubusercontent.com/Tanzamul-Azad/FindSpace/main/infra/deploy/prepare-server.sh | bash
   ```
   Log out and in again, then start the site. The first build takes 10 to 15 minutes. It writes
   `infra/deploy/.env` with new random secrets; `--sample` loads the example places for a preview.
   ```sh
   ~/FindSpace/infra/deploy/start.sh findspace.duckdns.org --sample
   ```
5. **Sign-in and the assistant:** put `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` and
   `GEMINI_API_KEY` in the server's `infra/deploy/.env` (`nano`), run `start.sh` again, and add
   `https://<address>/api/v1/auth/social/google/callback` to the Google client's redirect addresses.
   Then sign in on the site once and make yourself the admin with the same email. The console is at
   `/en/admin`; it asks for an authenticator app the first time (ADR 0020).
   ```sh
   cd ~/FindSpace/infra/deploy && docker compose -f compose.prod.yaml exec api python manage.py make_admin you@example.com
   ```
6. **Deploys from GitHub:** make a deploy-only SSH key, put its public half in the server's
   `~/.ssh/authorized_keys`, and add repository secrets `DEPLOY_HOST`, `DEPLOY_USER`,
   `DEPLOY_SSH_KEY` and the independently verified host key in `DEPLOY_KNOWN_HOSTS`.
   Deploy from main only after all three checks succeed. See the [release checklist](runbooks/release.md).
7. **Email:** Brevo account → verify the sender domain (needs the real domain) → SMTP key → set
   `EMAIL_URL` in `.env` and redeploy.
8. Preview keeps 14 days of daily dumps and media on the host. Live mode requires a separate encrypted recovery mount and WAL archive. Follow the [restore drill](runbooks/release.md) before taking real data.

## What this does not cover yet

- Example places are for a preview only. Nobody can sign in as an example person there, so nobody
  answers messages to them, and the footer says that the places are examples. For the launch, start
  with an empty database and set `SITE_STAGE=live` in `.env`.
- The operator provisions the protected recovery mount, monitors it externally and enforces retention. No remote storage service is provisioned by this repository.
- The containers are built and started on an ARM machine by CI (the "Server" check), not yet on
  Oracle's. `postgis/postgis` has no ARM build, so the database image is built from the official
  PostgreSQL one (`infra/deploy/postgis.Dockerfile`).
- Monitoring: add a free uptime check (for example UptimeRobot) on `/api/v1/health`.

## Sources

- Oracle Always Free resources (read 26 Dec 2026): https://docs.oracle.com/iaas/Content/FreeTier/resourceref.htm
- Oracle sign-up, card and home region (read 26 Dec 2026): https://docs.oracle.com/en-us/iaas/Content/GSG/Tasks/signingup.htm
- Azure for Students: https://learn.microsoft.com/en-us/azure/education-hub/about-azure-for-students , https://azure.microsoft.com/en-us/free/students/
- Azure prices: https://prices.azure.com/api/retail/prices
- Reported 2026 A1 limit change: https://infoq.com/news/2026/07/oracle-cloud-free-tier-limits/
- Google Cloud free e2-micro: https://cloud.google.com/free/docs/compute-getting-started
- Neon free plan: https://neon.com/docs/introduction/free-plan
- Cloudflare R2 pricing: https://developers.cloudflare.com/r2/platform/pricing/
- Cloudflare Workers limits: https://developers.cloudflare.com/workers/platform/limits
- Vercel Hobby fair use: https://vercel.com/docs/limits/fair-use-guidelines
- Render free tier: https://render.com/docs/free
- Brevo free SMTP: https://www.brevo.com/free-smtp-server/
