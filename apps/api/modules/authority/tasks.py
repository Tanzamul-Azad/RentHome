from celery import shared_task
from django.db.models import Q
from django.utils import timezone

from . import services


@shared_task
def expire_grants() -> int:
    return services.sweep(Q(expires_at__lte=timezone.now()))
