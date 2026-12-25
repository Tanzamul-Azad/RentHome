# ADR 0020: Staff give a code from their phone before the console opens

Date: 26 Dec 2026 · Status: accepted · Extends ADR 0017

**Context:** the console shows people's phone numbers and money, and a member of staff signed in like anyone else. A password that leaked, or a mailbox someone else can read, was enough to open it. The master plan (§13) asks for a second step for staff.

**Decision:**
- After signing in, staff type a six-digit code from an authenticator app (TOTP, RFC 6238). The first time, the console shows a QR code and the key to set the app up. It is written with Python's standard library, so there is no new package and no cost per code, unlike SMS.
- **The secret is not stored.** It is made from the server's `SECRET_KEY` and a random salt in the database, so a copy of the database alone cannot make codes.
- A code works once. The step lasts 12 hours in that browser. Ten wrong codes in 15 minutes lock it, apart from the password lock.
- The API enforces it on every staff call (`common/permissions.py` answers `SECOND_STEP_NEEDED`), and Django Admin asks for it too.
- `STAFF_SECOND_STEP` is on unless a setting turns it off. Local development turns it off, so the sample staff open the console at once.

**Consequences:**
- Setting the app up and resetting it are written in the staff log.
- Someone who loses their phone needs `manage.py reset_second_step <email>`, run by whoever has the server. Check that it is really them first.
- A new `SECRET_KEY` makes every member of staff set their app up again. Delete the rows with the same command.
- Django Admin alone is no longer enough on a new server: open the web console and give the code there first.
