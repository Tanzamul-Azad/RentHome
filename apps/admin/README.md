# apps/admin: staff console (Next.js)

Review queues (verification, reports, cases, appeals, privacy requests), evidence viewer, users, units, grants, audit log, config and feature flags.

Runs on its own domain and never shares cookies with `apps/web`. Every staff action is written to the audit log; sensitive actions need step-up auth.

**Status:** after the public pages (see `docs/STATUS.md`).
