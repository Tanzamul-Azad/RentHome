"""The Celery app: background jobs (SMS, email, alerts, clean-up) run by `celery -A config worker`
and scheduled by `celery -A config beat` (the schedule below)."""

import os

from celery import Celery
from celery.schedules import crontab

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings.dev")

app = Celery("findspace")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks()
app.conf.beat_schedule = {
    "settle-fees": {"task": "modules.commerce.tasks.reconcile", "schedule": 300},
    "expire-grants": {"task": "modules.authority.tasks.expire_grants", "schedule": 300},
    "drain-outbox": {"task": "common.drain", "schedule": 5},
    # "At once" alerts go out when a place opens; this sends the daily ones, and what was missed.
    "send-alerts": {"task": "modules.discovery.tasks.send_alerts", "schedule": 600},
    # Mid-morning, so nobody is woken by "still vacant?".
    "vacancy-reminders": {
        "task": "modules.availability.tasks.send_reminders",
        "schedule": crontab(hour=10, minute=30),
    },
    "measure-reply-times": {
        "task": "modules.messaging.tasks.measure_reply_times",
        "schedule": crontab(hour=4, minute=0),
    },
    "purge-idempotency-keys": {
        "task": "common.tasks.purge_idempotency_keys",
        "schedule": crontab(hour=3, minute=0),
    },
    "clear-sessions": {
        "task": "common.tasks.clear_sessions",
        "schedule": crontab(hour=3, minute=10),
    },
    "sweep-photos": {
        "task": "modules.inventory.tasks.sweep_photos",
        "schedule": crontab(hour=3, minute=30),
    },
    "purge-answered-questions": {
        "task": "modules.trust.tasks.purge_answered_questions",
        "schedule": crontab(hour=3, minute=40),
    },
    "purge-delivery-log": {
        "task": "modules.notifications.tasks.purge_delivery_log",
        "schedule": crontab(hour=3, minute=50),
    },
    "purge-sign-in-records": {
        "task": "modules.identity.tasks.purge_old_records",
        "schedule": crontab(hour=3, minute=20),
    },
}
