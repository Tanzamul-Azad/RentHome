"""Scheduled discovery jobs (CELERY_BEAT_SCHEDULE)."""

from celery import shared_task
from django.utils import timezone

from . import renter


@shared_task
def send_alerts() -> int:
    """New-match alerts that are due: instant ones every run, daily ones once a day."""
    return renter.send_due(timezone.now())
