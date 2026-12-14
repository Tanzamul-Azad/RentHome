"""The Celery app: background jobs (SMS, email, alerts, clean-up) run by `celery -A config worker`
and scheduled by `celery -A config beat` (the schedule below)."""

import os

from celery import Celery
from celery.schedules import crontab

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.dev")

app = Celery("bharaghor")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
app.conf.beat_schedule = {
    # Instant alerts go out within 10 minutes; daily ones once a day (renter.send_due decides).
    "send-alerts": {"task": "modules.discovery.tasks.send_alerts", "schedule": 600},
    "purge-idempotency-keys": {
        "task": "common.tasks.purge_idempotency_keys",
        "schedule": crontab(hour=3, minute=0),
    },
    "clear-sessions": {
        "task": "common.tasks.clear_sessions",
        "schedule": crontab(hour=3, minute=10),
    },
    "purge-sign-in-records": {
        "task": "modules.identity.tasks.purge_old_records",
        "schedule": crontab(hour=3, minute=20),
    },
}
