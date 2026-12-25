"""Transactional queue. Never persist a one-time sign-in secret in this table."""

import logging
from datetime import timedelta
from typing import Any

from celery import current_app
from django.conf import settings
from django.db import transaction
from django.utils import timezone

from .models import PendingJob

logger = logging.getLogger(__name__)


def discard_messages(addresses: list[str]) -> None:
    if addresses:
        PendingJob.objects.filter(
            task__startswith="modules.notifications.", arguments__0__in=addresses
        ).delete()


def run_later(task: Any, *args: Any) -> None:
    if settings.CELERY_TASK_ALWAYS_EAGER:
        transaction.on_commit(lambda: task.delay(*args))
    elif args[-1] in ("sign_in_code", "owner_code"):
        transaction.on_commit(
            lambda: task.apply_async(
                args=args, expires=settings.AUTH_CODE_TTL, argsrepr="(redacted)"
            )
        )
    else:
        PendingJob.objects.create(task=task.name, arguments=list(args), due=timezone.now())


def drain() -> int:
    from django.core.cache import cache

    cache.set("jobs:last-drain", timezone.now().timestamp(), 90)
    count = 0
    for _ in range(50):
        with transaction.atomic():
            job = (
                PendingJob.objects.select_for_update(skip_locked=True)
                .filter(due__lte=timezone.now())
                .order_by("due")
                .first()
            )
            if job is None:
                break
            if job.created_at < timezone.now() - timedelta(days=1):
                logger.error("Expired job %s %s", job.pk, job.task)
                job.delete()
                continue
            try:
                with transaction.atomic():
                    task = current_app.tasks[job.task]
                    task.apply(args=job.arguments, task_id=str(job.pk), throw=True, retries=6)
            except Exception:
                job.attempts += 1
                job.due = timezone.now() + timedelta(seconds=min(2 ** min(10, job.attempts), 900))
                job.save(update_fields=["attempts", "due"])
                logger.warning("Retry job %s %s attempt %d", job.pk, job.task, job.attempts)
            else:
                job.delete()
                count += 1
    return count
