"""Scheduled messaging jobs (config/celery.py)."""

from celery import shared_task
from django.utils import timezone

from . import services


@shared_task
def measure_reply_times() -> int:
    return services.measure_reply_times(timezone.now())
