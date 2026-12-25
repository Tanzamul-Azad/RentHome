# Module: reputation

**Owns:** stories: how it went for a person, in their own words. Later (Phase 2): reviews of places and mutual confirmations.

- A signed-in person writes one story from their account page (`/v1/me/story`). It waits until staff read it in the console (`/v1/staff/stories`); changing the words sends it back.
- `/v1/stories` gives the public ones: first name, renter or owner, area. Never a full name, photo or contact.
- Stories from `seed_sample` carry `sample: true` and the page says so. They disappear as soon as one real story is shown.
- No stars or averages, and nobody can write a story for someone else. Never show a rating before real reviews exist.
- A story goes when the person takes it back or deletes the account.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
