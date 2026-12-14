"""The trust module's public interface."""

from common.problems import ApiProblem
from modules.inventory import services as inventory

from .models import Report


def report(listing: str, reason: str, details: str, reporter: str | None) -> str:
    """File a report and return the reference people can quote to support."""
    if not inventory.exists(listing):
        raise ApiProblem(400, "VALIDATION", errors=[{"field": "listing", "code": "not_found"}])
    created = Report.objects.create(
        listing=listing, reason=reason, details=details, reporter=reporter or ""
    )
    return created.reference
