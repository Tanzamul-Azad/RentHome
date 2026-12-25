"""Scheduled clean-up of old questions (CELERY_BEAT_SCHEDULE)."""

from celery import shared_task
from django.utils import timezone

from . import services


@shared_task
def purge_answered_questions() -> int:
    return services.purge_answered(timezone.now())
