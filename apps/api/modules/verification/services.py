"""The verification module's public interface. Other modules call these, never the models."""

from collections import defaultdict
from collections.abc import Iterable
from datetime import datetime

from django.db import transaction

from common import events

from .models import Check


def checks_for(listing: str) -> list[tuple[str, datetime]]:
    """Passed checks on one listing, oldest first: (kind, when)."""
    return [(c.kind, c.checked_at) for c in Check.objects.filter(listing=listing)]


def checks_by_listing(listings: Iterable[str]) -> dict[str, list[tuple[str, datetime]]]:
    found: defaultdict[str, list[tuple[str, datetime]]] = defaultdict(list)
    for check in Check.objects.filter(listing__in=list(listings)):
        found[check.listing].append((check.kind, check.checked_at))
    return dict(found)


@transaction.atomic
def replace_checks(listing: str, checks: Iterable[tuple[str, datetime]]) -> None:
    Check.objects.filter(listing=listing).delete()
    Check.objects.bulk_create(
        Check(listing=listing, kind=kind, checked_at=at) for kind, at in checks
    )
    events.publish(events.CHECKS_CHANGED, listing)
