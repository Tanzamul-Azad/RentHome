"""Scheduled inventory jobs (config/celery.py)."""

from celery import shared_task

from . import photos


@shared_task
def sweep_photos() -> int:
    """Delete stored photo files that no listing uses any more."""
    return photos.sweep()
