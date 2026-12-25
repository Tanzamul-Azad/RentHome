"""Redacted readiness check for release and periodic monitoring."""

from datetime import timedelta
from pathlib import Path
from typing import Any

from django.conf import settings
from django.core.cache import cache
from django.core.management.base import BaseCommand, CommandError
from django.utils import timezone

from common.models import PendingJob
from modules.identity import services as identity


class Command(BaseCommand):
    help = "Check scheduler heartbeat, pending jobs, sign-in and media."

    def handle(self, *args: Any, **options: Any) -> None:
        now = timezone.now()
        if (
            not settings.CELERY_TASK_ALWAYS_EAGER
            and now.timestamp() - float(cache.get("jobs:last-drain", 0)) > 60
        ):
            raise CommandError("Scheduler heartbeat missing")
        if PendingJob.objects.filter(created_at__lt=now - timedelta(minutes=10)).exists():
            raise CommandError("Delivery backlog exceeds 10 minutes")
        if settings.SITE_STAGE == "live" and not identity.sign_in_methods():
            raise CommandError("No sign-in channel")
        if not Path(str(settings.MEDIA_ROOT)).is_dir():
            raise CommandError("Media volume unavailable")
        self.stdout.write("Release health OK")
