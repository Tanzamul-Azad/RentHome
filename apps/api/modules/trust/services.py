"""The trust module's public interface."""

from datetime import datetime
from typing import Any

from django.db import transaction

from common.problems import ApiProblem
from modules.inventory import services as inventory

from .models import Report, Status


def report(listing: str, reason: str, details: str, reporter: str | None) -> str:
    """File a report and return the reference people can quote to support."""
    if not inventory.exists(listing):
        raise ApiProblem(400, "VALIDATION", errors=[{"field": "listing", "code": "not_found"}])
    created = Report.objects.create(
        listing=listing, reason=reason, details=details, reporter=reporter or ""
    )
    return created.reference


def report_json(found: Report) -> dict[str, Any]:
    """A report as staff see it. The reporter stays out: staff judge the listing, not them."""
    return {
        "reference": found.reference,
        "listing": found.listing,
        "reason": found.reason,
        "details": found.details,
        "status": found.status,
        "decisionNote": found.decision_note,
        "createdAt": found.created_at.isoformat(),
        "decidedAt": found.decided_at.isoformat() if found.decided_at else None,
    }


def queue(status: str, limit: int) -> list[dict[str, Any]]:
    """Reports in one status, oldest first for open ones (first come, first decided)."""
    order = "created_at" if status == Status.OPEN else "-decided_at"
    return [report_json(r) for r in Report.objects.filter(status=status).order_by(order)[:limit]]


@transaction.atomic
def decide(reference: str, status: str, note: str, now: datetime) -> dict[str, Any]:
    found = Report.objects.select_for_update().filter(reference=reference).first()
    if found is None:
        raise ApiProblem(404, "NOT_FOUND")
    if found.status != Status.OPEN:
        raise ApiProblem(409, "ALREADY_DECIDED")
    found.status = status
    found.decision_note = note
    found.decided_at = now
    found.save(update_fields=["status", "decision_note", "decided_at"])
    return report_json(found)


def load_sample(item: dict[str, str], now: datetime) -> None:
    """One sample report (seed_sample), decided when its status says so. Skipped when a report
    with the same listing and details exists, so the command can run again."""
    if Report.objects.filter(listing=item["listing"], details=item["details"]).exists():
        return
    reference = report(item["listing"], item["reason"], item["details"], None)
    if item["status"] != Status.OPEN:
        decide(reference, item["status"], item["decisionNote"], now)
