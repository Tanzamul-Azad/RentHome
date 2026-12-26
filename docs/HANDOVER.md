# Handover: picking up FindSpace

Updated 25 Dec 2026 (written 14 Dec) for the teammate who continues the work. Read `CLAUDE.md` first (house rules),
then `docs/STATUS.md` (where things stand). This page is the short path in.

## 1. Run it on your machine

Needs Node 22 (`.nvmrc`), pnpm 9 (`corepack enable`) and Docker Desktop. Python is not needed on
your machine: the API runs in Docker.

```sh
pnpm install
docker compose -f infra/docker/compose.yaml up -d          # PostGIS, Redis, API on :8000, worker, beat
docker compose -f infra/docker/compose.yaml exec api python manage.py seed_sample   # synthetic places and people
cp apps/web/.env.example apps/web/.env.local
pnpm --filter @findspace/web dev                             # http://localhost:3000
```

Sign-in codes in development are always the test code in `infra/docker/compose.yaml`
(`AUTH_TEST_CODE`); the sample people are in `apps/api/seed/sample-accounts.json` (synthetic, never
real people). The first entry under `listers` owns approved places, so signing in by email as that
lister shows a full owner dashboard at `/en/host`. The admin console is at `/en/admin`; Django Admin, for repairs, is at http://localhost:8000/admin/.

Without Docker (Windows, about 160 MB of memory): `pnpm api:setup` once, then `pnpm api`. See
`infra/local/README.md`. `pnpm api:test` starts it on a new database for the browser tests.

The console asks staff for a code from an authenticator app (ADR 0020). It is off on your computer;
set `STAFF_SECOND_STEP=1` to try it. In production a lost phone needs
`manage.py reset_second_step <email>`. At launch, set `SITE_STAGE=live` for the web app: it takes the
preview line off the footer.

## 2. Checks before every push

| Where | Command |
|---|---|
| Web | `pnpm --filter @findspace/web lint`, `typecheck`, `test` (Vitest), `e2e` (Playwright, needs the Docker stack and the dev server) |
| API | `docker compose -f infra/docker/compose.yaml run --rm -T api sh -c "ruff format . && ruff check . && mypy . && python manage.py makemigrations --check --dry-run && python manage.py spectacular --validate --fail-on-warn --file /tmp/o.json && pytest"` |
| Budget | `pnpm --filter @findspace/web build`: initial JS on public pages stays at or under 170 KB gzip |

CI (`.github/workflows/ci.yml`) runs the same on every pull request.

## 3. Where things are

- `apps/web/src/app/[lang]/…`: pages. `apps/web/src/features/<area>/`: the code for each area
  (search, listing, list, workspace, saved, auth).
- `apps/api/modules/<name>/`: one Django app per domain; each has a README. Modules talk to each
  other only through `services.py` or events.
- `packages/contracts`: data shapes (zod). `packages/i18n/messages`: every UI string, in en and bn.
  `packages/ui`: tokens and shared components.
- `docs/design/pages/*.md`: why each page looks as it does. `docs/adr/`: decisions.

## 4. What is done

Every page reads the Django API, and each write was followed down to its database row:

- **Renters:** search with filters, near a place, or in their own words; listing page with dated
  checks, travel times and the usual rent for the area; saved places and comparison; alerts;
  messages with an owner; reports; account, data and deletion.
- **Owners:** three listing steps with photos, sent for review; the reviewer's note on a sent-back
  place; "still vacant?" reminders with a one-tap answer; a To-Let board to print.
- **Staff:** the review desk (queue, decisions, dated checks, reports, questions, pilot figures).
- **Sign-in:** phone or email code, email and password, Google (ADR 0014).

Coverage is all of Dhaka: 21 areas, 56 blocks (ADR 0015).

## 5. What is next, in order

1. **Outside accounts** (`docs/FOUNDER_SETUP.md`): an email sender, and an SMS gateway once there
   is a trade licence. Until then only email codes, passwords and Google can work in production.
2. **Deploy** with `docs/DEPLOY_FREE.md`. The images and the nightly backup are written, and the
   compose file validates; they have not been built on the ARM server yet.
3. **Real places** in place of the samples, checked by people who can travel across Dhaka.
4. **Before launch:** a lawyer's review of Terms and Privacy, a native reader for the Bangla, and
   Lighthouse plus a real mid-range Android phone.

## 6. Rules that are easy to miss

- Never show "Negotiable"; always the full monthly total, with unknown parts marked unknown.
- No bare "Verified" badge: evidence chips with the check's name and date.
- No exact address, house number, precise pin or phone number in any public page or response.
- No invented numbers, reviews or logos. Seeds and tests use synthetic data only.
- UI text only from `packages/i18n`, in both languages. Design tokens only, no hex in components.
  Colour meanings on app pages are fixed (see `docs/design/pages/workspaces.md`).
- Every state-changing POST takes an `Idempotency-Key`; stale writes answer 409 `VERSION_CONFLICT`.
- Ask the founder before adding a package, a paid service, or anything hard to undo.
- Never commit `.env` files or secrets. Commit messages follow Conventional Commits
  (`CLAUDE.md` §6).
