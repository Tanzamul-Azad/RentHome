"""The trust module's public interface."""

from datetime import datetime, timedelta
from typing import Any

from django.db import transaction

from common.problems import ApiProblem
from modules.identity import services as identity
from modules.inventory import services as inventory
from modules.notifications import services as notifications
from modules.notifications import templates

from .models import Question, Reason, Report, Status


def report(listing: str, reason: str, details: str, reporter: str | None) -> str:
    """File a report and return the reference people can quote to support."""
    if not inventory.exists(listing):
        raise ApiProblem(400, "VALIDATION", errors=[{"field": "listing", "code": "not_found"}])
    created = Report.objects.create(
        listing=listing, reason=reason, details=details, reporter=reporter or ""
    )
    return created.reference


def report_json(found: Report, place: dict[str, Any] | None) -> dict[str, Any]:
    """A report as staff see it. The reporter stays out: staff judge the listing, not them."""
    return {
        "reference": found.reference,
        "listing": found.listing,
        "place": place,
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
    rows = list(Report.objects.filter(status=status).order_by(order)[:limit])
    places = inventory.glimpses([row.listing for row in rows])
    return [report_json(row, places.get(row.listing)) for row in rows]


def open_count() -> int:
    return Report.objects.filter(status=Status.OPEN).count()


def upheld_against(listings: list[str]) -> int:
    """How many reports about these places staff acted on."""
    return Report.objects.filter(listing__in=listings, status=Status.ACTIONED).count()


# What a lister is told to correct when a report takes their place down.
_TO_CORRECT = {
    Reason.TAKEN: inventory.SentBackReason.FACTS,
    Reason.INCORRECT: inventory.SentBackReason.FACTS,
}


@transaction.atomic
def decide(
    reference: str, status: str, note: str, now: datetime, take_down_by: str | None = None
) -> dict[str, Any]:
    """Close an open report. `take_down_by` is the reviewer when the place must leave search too."""
    found = Report.objects.select_for_update().filter(reference=reference).first()
    if found is None:
        raise ApiProblem(404, "NOT_FOUND")
    if found.status != Status.OPEN:
        raise ApiProblem(409, "ALREADY_DECIDED")
    found.status = status
    found.decision_note = note
    found.decided_at = now
    found.save(update_fields=["status", "decision_note", "decided_at"])
    if take_down_by and status == Status.ACTIONED:
        reason = _TO_CORRECT.get(Reason(found.reason), inventory.SentBackReason.OTHER)
        inventory.take_down(
            found.listing, inventory.Verdict(False, take_down_by, now, reason, note)
        )
    return report_json(found, inventory.glimpses([found.listing]).get(found.listing))


def ask(
    topic: str, text: str, reply_to: str, account: str | None, lang: identity.Lang, now: datetime
) -> str:
    """Keep a question to the team and return the reference people can quote about it."""
    channel = "email" if "@" in reply_to else "sms"
    try:
        contact = identity.normalize(channel, reply_to)
    except ApiProblem as error:
        problem = [{"field": "replyTo", "code": "invalid"}]
        raise ApiProblem(400, "VALIDATION", errors=problem) from error
    created = Question.objects.create(
        topic=topic,
        text=text,
        reply_to=contact,
        account=account or "",
        language=lang,
        created_at=now,
    )
    return created.reference


def answer(question: Question, now: datetime) -> bool:
    """Close a question with its answer. True when the answer went out by email; a person who left
    a phone number is called instead."""
    question.answered_at = now
    question.save(update_fields=["answer", "answered_at"])
    if "@" not in question.reply_to or not notifications.email_available():
        return False
    lang: identity.Lang = "bn" if question.language == "bn" else "en"
    subject = templates.ANSWER_SUBJECT[lang].format(reference=question.reference)
    notifications.send_email(question.reply_to, subject, question.answer, "question_answer")
    return True


def forget(account: str) -> None:
    """A deleted account's questions go with it, and its reports no longer name it."""
    Question.objects.filter(account=account).delete()
    Report.objects.filter(reporter=account).update(reporter="")


def purge_answered(now: datetime) -> int:
    return Question.objects.filter(answered_at__lt=now - timedelta(days=180)).delete()[0]


def load_sample(item: dict[str, str], now: datetime) -> None:
    """One sample report (seed_sample), decided when its status says so. Skipped when a report
    with the same listing and details exists, so the command can run again."""
    if Report.objects.filter(listing=item["listing"], details=item["details"]).exists():
        return
    reference = report(item["listing"], item["reason"], item["details"], None)
    if item["status"] != Status.OPEN:
        decide(reference, item["status"], item["decisionNote"], now)
