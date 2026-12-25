# Module: notifications

**Owns:** bn/en templates, preferences, channels, delivery log.
**Phase:** MVP.

**Built (14 Dec 2026):** `send_sms` and `send_email` in bn or en (`templates.py`), with a `Delivery` log that keeps a masked address and no message text. SMS needs a gateway (`SMS_BACKEND`): `console` logs it in development; production refuses until one is chosen.

Quiet hours and dedupe. Templates exist in both languages.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
