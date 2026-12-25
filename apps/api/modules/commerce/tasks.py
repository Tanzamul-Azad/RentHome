from celery import shared_task
from django.db.models import F

from common.problems import ApiProblem

from . import checkout
from .models import Fee


@shared_task
def reconcile() -> int:
    if not checkout.start_date():
        return 0
    failures = 0
    for state in ("pending", "paid"):
        batch = Fee.objects.filter(state=state).order_by(
            F("checked_at").asc(nulls_first=True), "pk"
        )[:20]
        for fee in batch:
            try:
                checkout.process(fee.listing, fee.payer, "sync")
            except ApiProblem:
                from django.utils import timezone

                Fee.objects.filter(pk=fee.pk).update(checked_at=timezone.now())
                failures += 1
    if failures:
        raise RuntimeError(f"{failures} listing fees could not be reconciled")
    return 0
