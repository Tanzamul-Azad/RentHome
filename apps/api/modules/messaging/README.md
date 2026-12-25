# Module: messaging

**Owns:** enquiries, conversations, messages, phone reveals, blocks.
**Phase:** MVP.

**Built (25 Dec 2026):** conversations about a place (`/v1/me/messages`), unread counts, reply, block, and a warning beside messages that ask for money early, ask for a code or carry a link (`signals.py`). `/v1/listings/{id}/number` shows a number only when the lister agreed. `measure_reply_times` works out "usually replies within" from real answers, and leaves it unknown below three.

**Visits (26 Dec 2026):** a message can carry a time to see the place. The person who was asked agrees or declines, either can suggest another time or cancel, and each answer is a message of its own, so unread counts and emails work as for words. A conversation has one visit at a time; times are 8 am to 8 pm in Dhaka, within 30 days.

**WhatsApp:** a conversation tells the renter whether the owner of the place said yes to WhatsApp (`whatsapp`). The number itself still comes only from `/v1/listings/{id}/number`, on a tap.

Idempotent sends. A phone number is revealed only with consent, and every reveal is logged.

Django app. Boundary: other modules use it only through `services.py` and its domain events, never its models. See `apps/api/README.md` and `docs/MASTER_PLAN.md` §6.
