"""The places renters can see now: confirmed within the confirm window."""

from datetime import datetime

from django.conf import settings
from django.db.models import Q, QuerySet

from .models import DiscoverableUnit


def fresh(now: datetime) -> QuerySet[DiscoverableUnit]:
    rows = DiscoverableUnit.objects.filter(Q(consent_until=None) | Q(consent_until__gt=now))
    if settings.SITE_STAGE == "live":
        rows = rows.exclude(public_id__startswith="s-")
    return rows.filter(confirmed_at__gte=now - settings.LISTING_CONFIRM_WINDOW)
