"""Scheduled availability jobs (config/celery.py)."""

from celery import shared_task
from django.utils import timezone

from . import services


@shared_task
def send_reminders() -> int:
    return services.send_due(timezone.now())
