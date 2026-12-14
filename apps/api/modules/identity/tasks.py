"""Scheduled identity clean-up (CELERY_BEAT_SCHEDULE)."""

from datetime import timedelta

from celery import shared_task
from django.utils import timezone

from . import security
from .models import CodeChallenge


@shared_task
def purge_old_records() -> int:
    """Sign-in codes after a day (only the hourly limit reads them) and the security log after
    180 days."""
    now = timezone.now()
    codes = CodeChallenge.objects.filter(created_at__lt=now - timedelta(days=1)).delete()[0]
    return codes + security.purge(now)
