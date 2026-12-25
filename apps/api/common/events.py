"""Domain events between modules, delivered in-process inside the caller's transaction.

A module publishes facts about its own data ("listing changed"); others subscribe in their
AppConfig.ready. Handlers run synchronously, so a projection updated by a handler commits or rolls
back with the change.
Slow or external work (SMS, email) is queued as a Celery job when the transaction commits
(common/jobs.py).
"""

from collections import defaultdict
from collections.abc import Callable

Handler = Callable[[str], None]

_handlers: defaultdict[str, list[Handler]] = defaultdict(list)


def subscribe(event: str, handler: Handler) -> None:
    if handler not in _handlers[event]:
        _handlers[event].append(handler)


def publish(event: str, subject: str) -> None:
    """`subject` is the public id of the thing that changed; handlers re-read what they need."""
    for handler in _handlers[event]:
        handler(subject)


LISTING_CHANGED = "inventory.listing_changed"
CHECKS_CHANGED = "verification.checks_changed"
PLACE_OPENED = "discovery.place_opened"
PLACE_CLOSED = "discovery.place_closed"
ACCOUNT_CHANGED = "identity.account_changed"
ACCOUNT_DELETED = "identity.account_deleted"
