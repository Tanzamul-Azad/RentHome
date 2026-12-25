"""Scheduled clean-up jobs that belong to no module."""

from celery import shared_task
from django.core.management import call_command

from . import idempotency, jobs


@shared_task(name="common.drain")
def drain() -> int:
    return jobs.drain()


@shared_task
def purge_idempotency_keys() -> int:
    return idempotency.purge()


@shared_task
def clear_sessions() -> None:
    call_command("clearsessions")
