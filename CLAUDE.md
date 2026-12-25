# CLAUDE.md: how to work in this repository

This file is for AI coding agents (Claude Code and others; `AGENTS.md` points here) and for new human contributors.
Read it fully before you change anything.

## 1. The project in five lines

- **bharaghor (Rent-a-Home):** a Bangladesh rental marketplace for verified, currently vacant seats, rooms and mess, for students and young workers.
- **Area:** all of Dhaka (21 areas, ADR 0015). Family flats come next, then apartment rent and sale.
- **Promise:** *what you see is real and current.*
- **Every listing shows:** who checked it and when, how fresh its availability is, and the full monthly cost.
- **Stack:**
  - Next.js 16 frontend (TypeScript)
  - Django 5 + Django REST Framework backend (Python)
  - PostgreSQL with PostGIS
  - Redis and Celery

## 2. Read in this order

1. `docs/STATUS.md`: where the project is and what to do next.
2. `docs/REQUIREMENTS.md`: what to build, the trust rules and the targets.
3. `docs/ARCHITECTURE.md`: the folder map, dependency rules and patterns.
4. `docs/SKILLS.md`: which skill to load for which job, and the agent workflow.
5. The README in the folder you are about to touch, such as `apps/web/README.md` or `apps/api/src/modules/<name>/README.md`.
6. `docs/MASTER_PLAN.md`: the full plan. Read the relevant section when a decision depends on it.

## 3. Repository map

```
apps/web        Next.js PWA: landing, public pages, renter and lister workspaces   (in progress)
apps/api        Django: REST API, Django Admin, Celery; modules/<15 Django apps>   (in progress)
packages/       ui · contracts · i18n · config · testing
services/ml     Python, Phase 3
infra/          local (API on Windows without Docker), docker (local stack), terraform (environments)
prototype/      static HTML landing: the design reference, not production code
docs/           plan, requirements, architecture, design, ADRs
.claude/skills  project skills (rent-a-home-design, premium-landing-craft)
```

## 4. Rules that are never broken

**Trust and privacy (product-critical)**
- Never show "Negotiable" or "Call for price". Show the full monthly total; mark unknown parts as unknown.
- Never show a bare "Verified" badge. Use evidence chips with the check's name and date.
- Freshness is always visible on cards and detail pages.
- Never invent metrics, user counts, ratings, testimonials, press or partner logos.
- Listing photos are real. Never use AI-generated or edited listing photos.
- Never expose an exact address, house number, precise pin, phone number (before an explicit reveal), NID or document images in a public page or response.

**Engineering**
- Strict typing:
  - TypeScript `strict` on the frontend; no `any` without a comment explaining why.
  - Typed Python with mypy on the backend.
  - ruff for Python lint and format.
- Respect boundaries:
  - apps use packages; packages never import apps;
  - one Django module uses another only through its `services.py` or its events, never its models.
- Data shapes come from `packages/contracts`. UI strings come from `packages/i18n`, in both bn and en; never hard-code UI text.
- In the API:
  - public serializers list their fields explicitly (never `__all__`);
  - every state-changing POST takes an `Idempotency-Key`;
  - stale writes get `409 VERSION_CONFLICT`;
  - errors are RFC 9457 problem+json.
- No secrets in the repo. Commit only `.env.example` files. Seeds and tests use synthetic data only.
- Keep the codebase clean, always:
  - delete unused files, starter boilerplate and temporary pages;
  - small focused files;
  - names that say what things are;
  - no dead code or commented-out blocks;
  - no TODO without an issue link.

**UI**
- Load the `rent-a-home-design` skill before any UI work. It wins over general design advice.
- Use design tokens only:
  - no literal hex colours in components;
  - animate only `opacity` and `transform`;
  - honour `prefers-reduced-motion`.
- Design every state: loading (skeleton), empty, error, offline and unknown value.
- Check every page at 390, 768, 1024 and 1440 wide, in bn and en, before calling it done.
- Budgets:
  - LCP ≤ 2.5 s on mid-range Android over 4G;
  - initial JS ≤ 170 KB gzip on public pages;
  - CLS ≤ 0.1;
  - touch targets ≥ 44 px.

## 5. How to work

1. **Start:** read `docs/STATUS.md`. Pick the next step, or the task you were given.
2. **Design a page:** follow the workflow in `docs/SKILLS.md`:
   - map sections to user questions;
   - gather references per section (Dribbble, Pinterest, Mobbin, benchmark sites) for patterns only;
   - write the page note in `docs/design/pages/`;
   - build desktop;
   - do a separate phone pass;
   - review at the four widths.
3. **Ask the founder first** before:
   - installing or downloading new third-party code or files;
   - making a decision that conflicts with a house rule;
   - doing anything hard to reverse or outward-facing.
4. **Verify:** run lint, typecheck and tests. For UI, look at the pages in a browser. Report what you checked and what you could not check. Never claim "accessible" or "pixel-perfect" without running the checks.
5. **Finish:** update `docs/STATUS.md`. Add an ADR in `docs/adr/` for any hard-to-reverse decision.

## 6. Git and authorship

- **The author and committer of every commit is the human maintainer:** `Tanzamul-Azad <i.m.tanjamul@gmail.com>`.
  - The repository's local git config sets this; do not change it.
  - **Do not add `Co-Authored-By` trailers or "Generated with" lines** to commits or PR descriptions.
- Use Conventional Commits:
  - `feat(web): add search results list`
  - `fix(api): reject stale listing version`
  - `docs: update status`
  - `chore: ...`
- Trunk-based: short-lived branches named `feat/...` or `fix/...`, merged into `main` by pull request with green checks.
- Never force-push `main`. Never commit `node_modules`, build output, `.env` files or personal data.

## 7. Commands

| Command | What |
|---|---|
| `pnpm prototype` | Serve the landing prototype at http://localhost:4321/v4-blend.html |
| `pnpm dev` | Run all apps (once they are scaffolded) |
| `pnpm lint` / `pnpm typecheck` / `pnpm test` | Checks across the workspace |
| `pnpm api` | Run the Django API on http://localhost:8000 without Docker, on Windows (first `pnpm api:setup`, see `infra/local/README.md`) |
| `docker compose -f infra/docker/compose.yaml up -d` | Run PostGIS and the Django API on http://localhost:8000 (see `apps/api/README.md`) |

Node 22 (`.nvmrc`), pnpm 9 (`corepack enable`).
