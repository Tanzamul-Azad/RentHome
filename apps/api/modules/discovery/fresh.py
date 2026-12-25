"""The places renters can see now: confirmed within the confirm window."""

from datetime import datetime

from django.conf import settings
from django.db.models import QuerySet

from .models import DiscoverableUnit


def fresh(now: datetime) -> QuerySet[DiscoverableUnit]:
    rows = DiscoverableUnit.objects.all()
    if settings.SITE_STAGE == "live":
        rows = rows.exclude(public_id__startswith="s-")
    return rows.filter(confirmed_at__gte=now - settings.LISTING_CONFIRM_WINDOW)
