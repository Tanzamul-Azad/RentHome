# ADR 0017: One admin console, a log and a money book that cannot be rewritten

Date: 25 Dec 2026 · Status: accepted · Extends ADR 0013; roles extend ADR 0011

**Context:** the review desk (ADR 0013) covered places and reports. Questions, stories, people, roles and money were in Django Admin or nowhere, so running the service meant two sites, two sign-ins and no single record of who did what. The founder asked for everything an admin needs in one place, including complaints, a log and revenue.

**Decision:**
- `/[lang]/admin` is the whole console, in eight sections: Overview, Places, Complaints, Questions, Stories, People, Money, Log. Each person sees only the sections their role allows (`SECTIONS` in `modules/identity/roles.py`), and every endpoint checks the permission again.
- **Roles:** Reviewer, Support, Finance and admin. An admin gives a role in People. Nobody can change their own role or suspend themselves. The first admin comes from `manage.py make_admin <email>`, for an account that already signs in on the site.
- **Log** (`modules/audit`): every staff action writes a line in the same transaction as the action. A database trigger refuses to change or delete a line.
- **Contact details** are masked. Showing them in full is an action, and it is written in the log.
- **Money** (`modules/commerce`): a book kept by hand, in whole taka. A mistake is undone by a second entry that reverses the first; the same kind of trigger keeps the rows as they were. Nothing is sold on the site yet (ADR 0008), so no payment arrives by itself and the page says so.
- **Suspended and deleted are different.** A suspended account can be allowed again. A deleted account has no name or contact left and cannot be brought back.

**Consequences:**
- The team needs one address and one sign-in. Django Admin stays for repairs to single records and needs its own password (`createsuperuser`).
- Test entries stay in a database's log and money book for good. Do not try things out in production.
- When plans go on sale, paid orders should write to the same book.
- An admin signs in like anyone else. A second step at sign-in for staff (master plan §13) is not built and should come before the team grows.
