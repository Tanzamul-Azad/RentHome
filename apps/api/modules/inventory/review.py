"""Staff review of submitted places: the queue, one place in full, and the decision."""

from dataclasses import dataclass
from datetime import datetime
from statistics import median
from typing import Any

from django.db import transaction

from common.problems import ApiProblem
from modules.audit import services as audit
from modules.authority import services as authority
from modules.commerce import services as commerce
from modules.verification import services as verification

from . import lister, photos
from .facts import evidence_complete, glimpses, listing_changed
from .models import Decision, ListerKind, Listing, Review, ReviewDecision


@dataclass(frozen=True)
class Verdict:
    approve: bool
    reviewer: str
    at: datetime
    reason: str = ""
    note: str = ""


def review_queue(limit: int, only: list[str] | None = None) -> list[dict[str, Any]]:
    """Places waiting for a decision, longest wait first; just the ones in `only` when given."""
    rows = Listing.objects.filter(review=Review.IN_REVIEW).order_by("submitted_at", "id")
    if only is not None:
        rows = rows.filter(public_id__in=only)
    batch = list(rows.prefetch_related("photos")[:limit])
    checks = verification.checks_by_listing(row.public_id for row in batch)
    mandates = authority.approved(
        [row.public_id for row in batch if row.lister_kind == ListerKind.MANAGER]
    )
    return [
        staff_view(row, checks.get(row.public_id, []), (row.public_id, row.lister) in mandates)
        for row in batch
    ]


def waiting_place(public_id: str, *, lock: bool = False) -> dict[str, Any]:
    rows = Listing.objects.filter(public_id=public_id, review=Review.IN_REVIEW)
    listing = (rows.select_for_update() if lock else rows).first()
    if listing is None:
        raise ApiProblem(404, "NOT_FOUND")
    return staff_view(listing)


def staff_view(
    listing: Listing, checks: list[tuple[str, datetime]] | None = None, consent: bool | None = None
) -> dict[str, Any]:
    """The lister's own view, plus who sent it, when, and where its photos were seen before."""
    return {
        **lister.view(listing, checks),
        "lister": listing.lister,
        "consent": consent
        if consent is not None
        else listing.lister_kind == ListerKind.MANAGER
        and authority.valid_until(listing.public_id, listing.lister) is not None,
        "submittedAt": listing.submitted_at.isoformat() if listing.submitted_at else None,
        "photosAlsoOn": photos.reused_in(listing),
    }


@transaction.atomic
def decide_review(public_id: str, expected: int, verdict: Verdict) -> None:
    """Approve a submitted place, or send it back with a reason the lister will read. The
    decision is kept as history."""
    listing = Listing.objects.select_for_update().filter(public_id=public_id).first()
    if listing is None:
        raise ApiProblem(404, "NOT_FOUND")
    if listing.review != Review.IN_REVIEW:
        raise ApiProblem(409, "ALREADY_DECIDED")
    if listing.version != expected:
        raise ApiProblem(409, "VERSION_CONFLICT", currentVersion=listing.version)
    if listing.lister == verdict.reviewer:
        raise ApiProblem(403, "OWN_LISTING")
    if verdict.approve and not listing.photos.exists():
        raise ApiProblem(422, "PHOTOS_NEEDED")
    if verdict.approve and not evidence_complete(listing):
        raise ApiProblem(422, "EVIDENCE_REQUIRED")
    ReviewDecision.objects.create(
        listing=public_id,
        version=listing.version,
        decision=Decision.APPROVED if verdict.approve else Decision.SENT_BACK,
        reason="" if verdict.approve else verdict.reason,
        note=verdict.note,
        reviewer=verdict.reviewer,
        submitted_at=listing.submitted_at,
        decided_at=verdict.at,
    )
    action = audit.Action.PLACE_APPROVED if verdict.approve else audit.Action.PLACE_SENT_BACK
    audit.record(verdict.reviewer, action, public_id, verdict.note)
    if verdict.approve and listing.lister_kind == ListerKind.OWNER:
        commerce.require_fee(public_id, listing.lister, listing.created_at)
    if not verdict.approve:
        authority.close(public_id)
    listing.review = Review.APPROVED if verdict.approve else Review.REJECTED
    listing.version += 1
    listing.save(update_fields=["review", "version", "updated_at"])
    listing_changed(public_id)


@transaction.atomic
def take_down(public_id: str, verdict: Verdict) -> bool:
    """Send an approved place back: it leaves search at once, and its lister reads why, corrects
    it and sends it again. False when the place was not approved, so nothing changed."""
    listing = (
        Listing.objects.select_for_update()
        .filter(public_id=public_id, review=Review.APPROVED)
        .first()
    )
    if listing is None:
        return False
    if listing.lister == verdict.reviewer:
        raise ApiProblem(403, "OWN_LISTING")
    ReviewDecision.objects.create(
        listing=public_id,
        version=listing.version,
        decision=Decision.SENT_BACK,
        reason=verdict.reason,
        note=verdict.note,
        reviewer=verdict.reviewer,
        submitted_at=None,
        decided_at=verdict.at,
    )
    audit.record(verdict.reviewer, audit.Action.PLACE_TAKEN_DOWN, public_id, verdict.note)
    authority.close(public_id)
    listing.review = Review.REJECTED
    listing.version += 1
    listing.save(update_fields=["review", "version", "updated_at"])
    listing_changed(public_id)
    return True


def waiting_count() -> int:
    return Listing.objects.filter(review=Review.IN_REVIEW).count()


def review_hours(since: datetime) -> tuple[float | None, int]:
    """(median hours from sent to decided, decisions counted) since then."""
    waits = [
        (row.decided_at - row.submitted_at).total_seconds() / 3600
        for row in ReviewDecision.objects.filter(decided_at__gte=since, submitted_at__isnull=False)
        if row.submitted_at
    ]
    return (round(median(waits), 1) if waits else None), len(waits)


def review_history(listers: set[str], ids: list[str]) -> tuple[dict[str, str], dict[str, int]]:
    from django.db.models import Count

    owners = dict(Listing.objects.filter(lister__in=listers).values_list("public_id", "lister"))
    returns = (
        ReviewDecision.objects.filter(listing__in=ids, decision=Decision.SENT_BACK)
        .order_by()
        .values("listing")
        .annotate(n=Count("pk"))
    )
    return owners, {row["listing"]: row["n"] for row in returns}


def times_sent_back(public_id: str) -> int:
    return ReviewDecision.objects.filter(listing=public_id, decision=Decision.SENT_BACK).count()


def review_decisions(limit: int) -> list[dict[str, Any]]:
    """The latest decisions, newest first."""
    rows = list(ReviewDecision.objects.all()[:limit])
    places = glimpses([row.listing for row in rows])
    return [
        {
            "listing": row.listing,
            "place": places.get(row.listing),
            "decision": row.decision,
            "reason": row.reason or None,
            "note": row.note,
            "at": row.decided_at.isoformat(),
        }
        for row in rows
    ]


@transaction.atomic
def add_visit_photo(public_id: str, data: bytes, kind: str) -> dict[str, Any]:
    """A photo our team took at the visit."""
    listing = (
        Listing.objects.select_for_update()
        .filter(public_id=public_id, review=Review.IN_REVIEW)
        .first()
    )
    if listing is None:
        raise ApiProblem(404, "NOT_FOUND")
    photos.add(listing, data, kind)
    from django.utils import timezone

    verification.record_check(public_id, "photos_on_site", False, timezone.now())
    listing.version += 1
    listing.save(update_fields=["version", "updated_at"])
    return staff_view(listing)
