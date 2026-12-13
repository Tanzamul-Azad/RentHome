# Module: inventory

**Owns:** buildings, units, listing versions, media refs, the listing state machine.
**Phase:** MVP.

**Built (13 Dec 2026):** `Listing` (independent `review` and `availability` states, `version`, a private exact `location`) and `Photo`; `services.public_facts()` is the only public view of a listing; `listing_changed()` publishes the change event; admin; `seed_sample` command.

Core domain. Optimistic concurrency on every listing version.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
