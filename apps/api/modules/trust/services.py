"""The trust module's public interface."""

from datetime import datetime, timedelta
from typing import Any

from django.conf import settings
from django.db import transaction
from django.db.models import Case, Count, Value, When

from common.problems import ApiProblem
from modules.audit import services as audit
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


def report_json(found: Report, place: dict[str, Any] | None, others: int = 0) -> dict[str, Any]:
    """A report as staff see it. The reporter stays out: staff judge the listing, not them."""
    return {
        "reference": found.reference,
        "listing": found.listing,
        "place": place,
        "reason": found.reason,
        "details": found.details,
        "status": found.status,
        "decisionNote": found.decision_note,
        "others": others,
        "createdAt": found.created_at.isoformat(),
        "decidedAt": found.decided_at.isoformat() if found.decided_at else None,
    }


# Someone may be losing money or being harassed: those are read before a wrong price.
_URGENT = Case(When(reason__in=[Reason.HARASSMENT, Reason.SCAM], then=Value(0)), default=Value(1))


def queue(status: str, limit: int) -> list[dict[str, Any]]:
    """Reports in one status: open ones with the urgent first, then the longest wait; decided
    ones latest first."""
    rows = Report.objects.filter(status=status)
    if status == Status.OPEN:
        rows = rows.order_by(_URGENT, "created_at")
    else:
        rows = rows.order_by("-decided_at")
    page = list(rows[:limit])
    listings = [found.listing for found in page]
    places, open_ones = inventory.glimpses(listings), open_against(listings)
    return [
        report_json(
            found,
            places.get(found.listing),
            max(0, open_ones.get(found.listing, 0) - (status == Status.OPEN)),
        )
        for found in page
    ]


def open_count() -> int:
    return Report.objects.filter(status=Status.OPEN).count()


def upheld_by_owner(owners: dict[str, str]) -> dict[str, int]:
    from collections import Counter

    places = Report.objects.filter(listing__in=list(owners), status=Status.ACTIONED).values_list(
        "listing", flat=True
    )
    return dict(Counter(owners[place] for place in places))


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
    reference: str, status: str, note: str, by: str, now: datetime, *, take_down: bool = False
) -> dict[str, Any]:
    """Close an open report, tell the person who sent it, and take the place out of search when
    asked. `by` is the reviewer."""
    found = Report.objects.select_for_update().filter(reference=reference).first()
    if found is None:
        raise ApiProblem(404, "NOT_FOUND")
    if found.status != Status.OPEN:
        raise ApiProblem(409, "ALREADY_DECIDED")
    found.status = status
    found.decision_note = note
    found.decided_at = now
    found.save(update_fields=["status", "decision_note", "decided_at"])
    acted = status == Status.ACTIONED
    action = audit.Action.REPORT_ACTIONED if acted else audit.Action.REPORT_DISMISSED
    audit.record(by, action, reference, note)
    _tell_reporter(found)
    if take_down and acted:
        reason = _TO_CORRECT.get(Reason(found.reason), inventory.SentBackReason.OTHER)
        inventory.take_down(found.listing, inventory.Verdict(False, by, now, reason, note))
    return report_json(found, inventory.glimpses([found.listing]).get(found.listing))


def _tell_reporter(found: Report) -> None:
    """A short email that we looked, for people who left one. It never says who listed the place
    or repeats the note, which is written for our own record."""
    person = identity.contact(found.reporter) if found.reporter else None
    if person is None or not person.email or not notifications.email_available():
        return
    texts = templates.REPORT_ACTIONED if found.status == Status.ACTIONED else templates.REPORT_KEPT
    subject = templates.REPORT_SUBJECT[person.lang].format(reference=found.reference)
    text = texts[person.lang].format(reference=found.reference)
    notifications.send_email(person.email, subject, text, "report_decided")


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


def advertising_proposal(
    data: dict[str, str], account: str | None, lang: identity.Lang, now: datetime
) -> str:
    text = (
        f"[Sponsorship]\nOrganization: {data['organization']}\nContact: {data['name']}\n"
        f"Area: {data['area']}\nBudget: {data['budget'] or 'Unspecified'}\n\n{data['proposal']}"
    )
    email = data["email"]
    reference = ask("other", text, email, account, lang, now)
    # Do not print contact details or campaign budgets to the development console.
    if settings.ADVERTISING_INBOX and str(settings.EMAIL_BACKEND).endswith(
        ("smtp.EmailBackend", "locmem.EmailBackend")
    ):
        notifications.send_email(
            settings.ADVERTISING_INBOX,
            f"FindSpace | Sponsorship proposal {reference}",
            f"Reference: {reference}\nEmail: {email}\n\n{text}",
            "advertising_proposal",
            reply_to=email,
        )
    return reference


def answer(question: Question, by: str, now: datetime) -> bool:
    """Close a question with its answer. True when the answer went out by email; a person who left
    a phone number is called instead."""
    question.answered_at = now
    question.save(update_fields=["answer", "answered_at"])
    audit.record(by, audit.Action.QUESTION_ANSWERED, question.reference)
    if "@" not in question.reply_to or not notifications.email_available():
        return False
    lang: identity.Lang = "bn" if question.language == "bn" else "en"
    subject = templates.ANSWER_SUBJECT[lang].format(reference=question.reference)
    notifications.send_email(question.reply_to, subject, question.answer, "question_answer")
    return True


def answer_waiting(reference: str, text: str, by: str, now: datetime) -> dict[str, Any]:
    """Answer an open question from the console. `emailed` says whether the answer went out."""
    with transaction.atomic():
        question = Question.objects.select_for_update().filter(reference=reference).first()
        if question is None:
            raise ApiProblem(404, "NOT_FOUND")
        if question.answered_at:
            raise ApiProblem(409, "ALREADY_DECIDED")
        question.answer = text
        emailed = answer(question, by, now)
    return {"question": question_json(question), "emailed": emailed}


def question_json(question: Question) -> dict[str, Any]:
    return {
        "reference": question.reference,
        "topic": question.topic,
        "text": question.text,
        "replyTo": question.reply_to,
        "language": question.language,
        "account": question.account or None,
        "answer": question.answer,
        "createdAt": question.created_at.isoformat(),
        "answeredAt": question.answered_at.isoformat() if question.answered_at else None,
    }


def questions(answered: bool, limit: int) -> list[dict[str, Any]]:
    """Open questions, longest wait first; or the latest answered ones."""
    rows = Question.objects.filter(answered_at__isnull=not answered)
    rows = rows.order_by("-answered_at" if answered else "created_at")
    return [question_json(question) for question in rows[:limit]]


def waiting_questions() -> int:
    return Question.objects.filter(answered_at__isnull=True).count()


def oldest_waiting() -> tuple[datetime | None, datetime | None]:
    """When the oldest open report and the oldest open question came in."""
    first = Report.objects.filter(status=Status.OPEN).order_by("created_at").first()
    asked = Question.objects.filter(answered_at__isnull=True).order_by("created_at").first()
    return (first.created_at if first else None, asked.created_at if asked else None)


def open_against(listings: list[str]) -> dict[str, int]:
    """Open reports per place, for the places that have any."""
    rows = Report.objects.filter(listing__in=listings, status=Status.OPEN).order_by()
    return {row["listing"]: row["n"] for row in rows.values("listing").annotate(n=Count("pk"))}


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
        decide(reference, item["status"], item["decisionNote"], "", now)
