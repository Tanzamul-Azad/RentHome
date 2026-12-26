"""Writing to the team from the help page, and the team's answer."""

from datetime import timedelta
from typing import Any

import pytest
from django.contrib.auth.models import User
from django.core import mail
from django.test import Client
from django.utils import timezone

from conftest import Api
from modules.trust import services
from modules.trust.models import Question

pytestmark = pytest.mark.django_db(transaction=True)

BODY = {"topic": "privacy", "text": "What do you keep about me?", "replyTo": "Rafi@Example.com "}


PROPOSAL = {
    "organization": "Sample Homes",
    "name": "Rafi",
    "area": "Dhaka",
    "email": "rafi@example.com",
    "proposal": "Sponsor a local area guide.",
}
ADS = "/v1/advertising-proposals"


def test_proposal_retries_share_one_receipt_and_one_email(api: Api, settings: Any) -> None:
    settings.ADVERTISING_INBOX = "ads@example.com"
    body = {**PROPOSAL, "budget": "BDT 2500", "to": "other@example.com"}
    sent = api.call("POST", ADS, body, key="proposal-1")
    assert sent.status_code == 201
    assert api.call("POST", ADS, body, key="proposal-1").json() == sent.json()
    question = Question.objects.get()
    assert question.reference == sent.json()["reference"]
    assert len(question.text) <= 1000
    assert len(mail.outbox) == 1
    message = mail.outbox[0]
    assert message.to == ["ads@example.com"]
    assert message.reply_to == [PROPOSAL["email"]]
    assert question.reference in message.subject
    assert all(value in message.body for value in [*PROPOSAL.values(), body["budget"]])


def test_proposal_needs_email_and_works_without_forwarding(api: Api, settings: Any) -> None:
    settings.ADVERTISING_INBOX = ""
    assert api.call("POST", ADS, {**PROPOSAL, "email": "01712345678"}).status_code == 400
    assert api.call("POST", ADS, PROPOSAL).status_code == 201
    assert Question.objects.get().reply_to == PROPOSAL["email"]
    assert not mail.outbox


def test_anyone_can_write_and_gets_a_reference(api: Api) -> None:
    first = api.call("POST", "/v1/questions", BODY, key="question-1")
    assert first.status_code == 201
    assert api.call("POST", "/v1/questions", BODY, key="question-1").json() == first.json()
    question = Question.objects.get()
    assert question.reference == first.json()["reference"]
    assert (question.reply_to, question.account) == ("rafi@example.com", "")


@pytest.mark.parametrize("reply_to", ["nobody", "0171234", "a@b"])
def test_it_needs_a_way_to_answer(api: Api, reply_to: str) -> None:
    refused = api.call("POST", "/v1/questions", {**BODY, "replyTo": reply_to})
    assert refused.json()["errors"] == [{"field": "replyTo", "code": "invalid"}]


def test_staff_answer_by_email_once(api: Api, admin_client: Client) -> None:
    api.call("POST", "/v1/questions", BODY)
    question = Question.objects.get()
    page = f"/admin/trust/question/{question.pk}/change/"
    assert admin_client.post(page, {"answer": "Only what is on your page."}).status_code == 302
    question.refresh_from_db()
    assert question.answered_at is not None
    assert mail.outbox[0].to == ["rafi@example.com"]
    assert question.reference in mail.outbox[0].subject
    admin_client.post(page, {"answer": "Something else"})
    question.refresh_from_db()
    assert question.answer == "Only what is on your page."
    assert len(mail.outbox) == 1


def test_questions_go_with_the_account_and_after_180_days(api: Api, admin_user: Any) -> None:
    assert isinstance(admin_user, User)
    api.sign_in("01812345678")
    api.call("POST", "/v1/questions", {**BODY, "replyTo": "018 1234 5678"})
    assert Question.objects.get().reply_to == "01812345678"
    assert api.call("DELETE", "/v1/me").status_code == 204
    assert not Question.objects.exists()

    Api().call("POST", "/v1/questions", BODY)
    now = timezone.now()
    Question.objects.update(answered_at=now - timedelta(days=179))
    assert services.purge_answered(now) == 0
    assert services.purge_answered(now + timedelta(days=2)) == 1
