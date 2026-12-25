# Module: inventory

**Owns:** buildings, units, listing versions, media refs, the listing state machine.
**Phase:** MVP.

**Built (13 Dec 2026):** `Listing` (independent `review` and `availability` states, `version`, a private exact `location`) and `Photo`; `services.public_facts()` is the only public view of a listing; `listing_changed()` publishes the change event; admin; `seed_sample` command.

**Lister places (14 Dec 2026):** `lister.py` and `/v1/me/places` give a signed-in account its own places: create a draft with any subset of answers, change it with the version it read (stale gets `409 VERSION_CONFLICT` with `currentVersion`), submit it once `category`, `block`, `gender`, `rent` and `availableFrom` are set (`422 LISTING_INCOMPLETE` lists what is missing), and confirm, pause, mark rented or reopen it. Someone else's place answers 404. A place in review or approved is locked (`409 LISTING_LOCKED`); a sent-back one becomes a draft again on its next change. Reviewers work through the web review desk. The pilot requires an owner declaration, at least one photo, recorded owner permission, a visit and on-site photography. Material edits clear the affected checks. The admin cannot alter property identity or add checks directly. Approved legacy listings without evidence leave search on rebuild. Send these back for a fresh submission.

**Photos (24 Dec 2026):** owners upload up to 15 a place; `jpeg.py` drops GPS, EXIF and any embedded second image before a photo is stored.

Core domain. Optimistic concurrency on every listing version.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
