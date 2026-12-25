# Module: notifications

**Owns:** bn/en templates, preferences, channels, delivery log.
**Phase:** MVP.

**Built (14 Dec 2026):** `send_sms` and `send_email` in bn or en (`templates.py`), with a `Delivery` log that keeps a masked address and no message text. SMS needs a gateway (`SMS_BACKEND`): `console` logs it in development; production refuses until one is chosen.

The HTTPS adapter is opt-in. The deployment sets `SMS_SEND_ENABLED=false`. With explicit activation, `SMS_BACKEND=https`, `SMS_URL` and `SMS_TOKEN`, the adapter posts JSON fields `to`, `text` and `template` using Bearer authorization, a stable Idempotency-Key for job retries and a five-second timeout. It rejects redirects and treats a 2xx response as acceptance. No phone or message is logged by the adapter. A provider must honor the key.

Ordinary messages use the database outbox. Pending payloads include destinations and message text. Restrict database and backup access. Success removes payloads. The drainer discards jobs older than one day. Codes bypass this table, go to the broker after commit and expire. See ADR 0021.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
