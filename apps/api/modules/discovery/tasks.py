"""Scheduled discovery jobs (CELERY_BEAT_SCHEDULE)."""

from celery import shared_task
from django.utils import timezone

from . import renter


@shared_task
def tell_waiting(place: str) -> int:
    """A place just became available: tell the people waiting for one like it."""
    return renter.tell_waiting(place, timezone.now())


@shared_task
def send_alerts() -> int:
    """Alerts that are due: daily ones once a day, and anything an "at once" alert missed."""
    return renter.send_due(timezone.now())
