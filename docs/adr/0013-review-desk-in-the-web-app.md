# ADR 0013: The review desk lives in the web app

Date: 25 Dec 2026 · Status: accepted · Changes the "Staff console: Django Admin first" part of ADR 0005

**Context:** ADR 0005 started with Django Admin and allowed a web console once the admin stopped being enough. Reviewing a place needs its photos at full size, the monthly bill as renters will see it, warnings drawn from other places (a reused photo, an unusual cost), a call to the owner, photos taken at the visit, and a reason the owner can act on. Reviewers do this standing in a doorway with a phone. Django Admin shows none of that well on a phone.

**Decision:**
- `/[lang]/admin` in `apps/web` is the review desk: places waiting, open reports, past decisions and the pilot's measures.
- It reads and writes only through `/v1/staff/*`. Every endpoint checks a Django permission (`trust.review_places` and its neighbours), so the page is a view and never the gate. People without the role see a page that says so.
- A decision carries the place's version and an idempotency key. A place that changed, or that a colleague already decided, answers 409 and the desk reloads the queue.
- Reviewers cannot decide on their own places.
- Django Admin stays for accounts, roles and repairs to single records.

**Consequences:**
- Reviewers need one address and one sign-in, the same as everyone else, in Bangla or English.
- Staff work happens on the public site's origin. The desk is `noindex`, disallowed in `robots.txt`, and its code loads only on that route.
- Two places can change a listing's review state. Both go through `modules/inventory/review.py`, so the rules and the history are the same.
