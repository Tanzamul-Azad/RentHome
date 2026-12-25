"""Starting a background job from inside a request."""

from typing import Any

from django.conf import settings
from django.db import transaction


def run_later(task: Any, *args: Any) -> None:
    """Queue `task` once the current transaction commits, so a job never sees uncommitted rows
    and a rolled-back request sends nothing. Without a broker (tests, no REDIS_URL) it runs now.
    """
    if settings.CELERY_TASK_ALWAYS_EAGER:
        task.delay(*args)
    else:
        transaction.on_commit(lambda: task.delay(*args))
