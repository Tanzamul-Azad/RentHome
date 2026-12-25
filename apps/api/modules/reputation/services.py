"""The reputation module's public interface: what people say about finding a place here."""

from datetime import datetime
from typing import Any

from django.db import transaction

from common.problems import ApiProblem
from modules.audit import services as audit
from modules.geo import services as geo
from modules.identity import services as identity

from .models import Status, Story


def own(account: str) -> dict[str, Any] | None:
    """What this person wrote and whether it is shown, or None when they wrote nothing."""
    story = Story.objects.filter(account=account).first()
    if story is None:
        return None
    return {
        "role": story.role,
        "text": story.text,
        "area": story.area or None,
        "status": story.status,
    }


def write(
    account: str, role: str, text: str, area: str, lang: identity.Lang, now: datetime
) -> dict[str, Any]:
    """Keep a person's story; it is shown after staff read it. The same words again change
    nothing, so a repeated save does not take a shown story down."""
    if area and area not in geo.area_slugs():
        raise ApiProblem(400, "VALIDATION", errors=[{"field": "area", "code": "not_found"}])
    if not Story.objects.filter(account=account, role=role, text=text, area=area).exists():
        Story.objects.update_or_create(
            account=account,
            defaults={
                "role": role,
                "text": text,
                "area": area,
                "language": lang,
                "status": Status.WAITING,
                "sample": False,
                "written_at": now,
                "decided_at": None,
            },
        )
    written = own(account)
    assert written is not None
    return written


def withdraw(account: str) -> None:
    """The person takes their story back, or deletes their account."""
    Story.objects.filter(account=account).delete()


@transaction.atomic
def decide(story: int, status: str, read_at: datetime | None, by: str, now: datetime) -> None:
    """Show a story or keep it out. `read_at` is when the words staff read were written."""
    found = Story.objects.select_for_update().filter(pk=story).first()
    if found is None:
        raise ApiProblem(404, "NOT_FOUND")
    if found.written_at != read_at:
        raise ApiProblem(409, "VERSION_CONFLICT")
    found.status = status
    found.decided_at = now
    found.save(update_fields=["status", "decided_at"])
    shown = status == Status.PUBLISHED
    action = audit.Action.STORY_PUBLISHED if shown else audit.Action.STORY_DECLINED
    audit.record(by, action, found.account)


def waiting_count() -> int:
    return Story.objects.filter(status=Status.WAITING).count()


def oldest_waiting() -> datetime | None:
    first = Story.objects.filter(status=Status.WAITING).order_by("written_at").first()
    return first.written_at if first else None


def _json(story: Story, names: dict[str, dict[str, str]]) -> dict[str, Any]:
    return {
        "id": story.pk,
        "firstName": names[story.account],
        "role": story.role,
        "text": story.text,
        "language": story.language,
        "area": story.area or None,
        "sample": story.sample,
    }


def for_staff(status: str, limit: int) -> list[dict[str, Any]]:
    """Stories in one status: waiting ones longest wait first, the rest latest decision first.
    Suspended people's are left out, as in public."""
    order = "written_at" if status == Status.WAITING else "-decided_at"
    stories = list(Story.objects.filter(status=status).order_by(order)[:limit])
    names = identity.first_names([story.account for story in stories])
    return [
        {
            **_json(story, names),
            "status": story.status,
            "account": story.account,
            "writtenAt": story.written_at.isoformat(),
        }
        for story in stories
        if story.account in names
    ]


def published(limit: int) -> list[dict[str, Any]]:
    """Stories to show in public, newest first. Suspended people's stories are left out, and real
    ones never stand beside samples."""
    shown = Story.objects.filter(status=Status.PUBLISHED)
    real = shown.filter(sample=False)
    stories = list((real if real.exists() else shown)[: limit * 2])
    names = identity.first_names([story.account for story in stories])
    return [_json(story, names) for story in stories if story.account in names][:limit]


def load_sample(item: dict[str, str], now: datetime) -> None:
    """One sample story (seed_sample), already shown. Safe to load again."""
    Story.objects.update_or_create(
        account=item["account"],
        defaults={
            "role": item["role"],
            "text": item["text"],
            "area": item["area"],
            "language": item["language"],
            "status": Status.PUBLISHED,
            "sample": True,
            "written_at": now,
            "decided_at": now,
        },
    )
