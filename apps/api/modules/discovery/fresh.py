"""The places renters can see now: confirmed within the confirm window."""

from datetime import datetime

from django.conf import settings
from django.db.models import QuerySet

from .models import DiscoverableUnit


def fresh(now: datetime) -> QuerySet[DiscoverableUnit]:
    return DiscoverableUnit.objects.filter(confirmed_at__gte=now - settings.LISTING_CONFIRM_WINDOW)
