# ADR 0021 · Pilot publication and delivery

26 December 2026 · Implemented for preview

The existing owner and representative field records a claim. During the pilot an owner must declare their role, submit a photo and receive separate staff checks for written permission, a site visit and photography. Review and projection both enforce eligibility. Representatives can save drafts. Allowing publication on their behalf needs a new owner-controlled consent record with scope, expiry and revocation. Never infer consent for legacy rows. Send an affected owner back through review.

An accepted notification is a queued instruction. Celery Beat polls a PostgreSQL outbox every five seconds. A worker locks pending rows with skip-locked semantics and runs each task under a savepoint. Retries use the job ID, back off and stop after one day. SMTP may accept twice if the worker dies after delivery and before commit. Sign-in codes are deliberately excluded from the durable payload table. Their broker handoff after commit can fail, in which case another code is needed. Eager mode also respects rollback.

Keep billing off and external language providers off in live mode. Preview and live use separate databases. Never promote a preview database. Both web build and runtime must agree on SITE_STAGE. The operator controls storage encryption, authentication credentials, provider tests and restoration drills.