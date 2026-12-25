"""Questions, every place, and complaints as the console handles them."""

from datetime import timedelta
from typing import Any

import pytest
from django.core import mail
from django.utils import timezone

from conftest import Api, MakeListing, person, staff
from modules.audit.models import Entry
from modules.trust import services
from modules.trust.models import Question, Report

pytestmark = pytest.mark.django_db(transaction=True)


def ask(reply_to: str) -> str:
    return services.ask("listing", "How do I list a mess?", reply_to, None, "en", timezone.now())


def answer(api: Api, reference: str) -> Any:
    body = {"answer": "Choose Mess on the first step."}
    return api.call("POST", f"/v1/staff/questions/{reference}/answer", body)


def test_an_answer_goes_out_once(
    api: Api, settings: Any, django_capture_on_commit_callbacks: Any
) -> None:
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    staff(api, "Support")
    mail.outbox.clear()
    reference = ask("rafi@example.com")
    with django_capture_on_commit_callbacks(execute=True):
        assert answer(api, reference).json()["emailed"] is True
    assert [message.to for message in mail.outbox] == [["rafi@example.com"]]
    assert answer(api, reference).json()["code"] == "ALREADY_DECIDED"
    assert Entry.objects.get(action="question_answered").target == reference


def test_a_phone_number_is_called_instead(api: Api) -> None:
    staff(api, "Support")
    reference = ask("01712345678")
    listed = api.get("/v1/staff/questions").json()
    assert (listed["waiting"], listed["questions"][0]["reference"]) == (1, reference)
    assert answer(api, reference).json()["emailed"] is False
    assert api.get("/v1/staff/questions").json()["waiting"] == 0
    done = api.get("/v1/staff/questions?status=answered").json()["questions"]
    assert done[0]["answer"] == "Choose Mess on the first step."
    assert Question.objects.get().answered_at is not None


def test_urgent_reports_come_first_then_the_longest_wait(
    api: Api, make_listing: MakeListing
) -> None:
    staff(api, "Reviewer")
    place = make_listing().public_id
    for reason, days in (("incorrect", 3), ("taken", 5), ("scam", 1)):
        reference = services.report(place, reason, "", None)
        sent = timezone.now() - timedelta(days=days)
        Report.objects.filter(reference=reference).update(created_at=sent)
    queue = api.get("/v1/staff/reports").json()["reports"]
    assert [report["reason"] for report in queue] == ["scam", "taken", "incorrect"]
    assert [report["others"] for report in queue] == [2, 2, 2]


@pytest.mark.parametrize(("status", "words"), [("actioned", "acted"), ("dismissed", "nothing")])
def test_the_person_who_reported_hears_back(
    make_listing: MakeListing,
    settings: Any,
    django_capture_on_commit_callbacks: Any,
    status: str,
    words: str,
) -> None:
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    person("u-rafi", "Rafi", email="rafi@example.com", language="en")
    reference = services.report(make_listing().public_id, "taken", "", "u-rafi")
    mail.outbox.clear()
    with django_capture_on_commit_callbacks(execute=True):
        services.decide(reference, status, "Owner lied to us", "u-staff", timezone.now())
    assert len(mail.outbox) == 1
    assert words in mail.outbox[0].body
    assert "lied" not in mail.outbox[0].body


def directory(api: Api, **asked: Any) -> dict[str, Any]:
    answer = api.call("POST", "/v1/staff/directory", asked)
    assert answer.status_code == 200
    found: dict[str, Any] = answer.json()
    return found


def test_every_place_is_found_by_id_area_owner_and_state(
    api: Api, make_listing: MakeListing
) -> None:
    staff(api, "Reviewer")
    live = make_listing()
    rented = make_listing(availability="rented", block="banasree-c")
    services.report(live.public_id, "taken", "", None)
    assert directory(api)["total"] == 2
    assert [p["id"] for p in directory(api, query=live.public_id)["places"]] == [live.public_id]
    assert [p["id"] for p in directory(api, query="Banasree C")["places"]] == [rented.public_id]
    assert directory(api, query="Rina")["total"] == 2
    assert directory(api, query="nobody at all")["total"] == 0
    assert directory(api, lister="u-test-lister")["total"] == 2
    assert directory(api, lister="u-nobody")["total"] == 0
    [found] = directory(api, state="live")["places"]
    assert (found["listerName"], found["openReports"]) == ("Rina Test", 1)


def test_a_place_is_taken_down_with_a_reason(api: Api, make_listing: MakeListing) -> None:
    staff(api, "Reviewer")
    place = make_listing().public_id
    path = f"/v1/staff/places/{place}/take-down"
    body = {"reason": "photos", "note": "The photos are of another flat."}
    assert api.call("POST", path, body).status_code == 204
    assert api.get(f"/v1/listings/{place}").status_code == 404
    assert api.call("POST", path, body).json()["code"] == "ALREADY_DECIDED"
    assert Entry.objects.get(action="place_taken_down").note == body["note"]


def test_the_overview_counts_what_waits(api: Api, make_listing: MakeListing) -> None:
    staff(api, "Reviewer")
    services.report(make_listing().public_id, "taken", "", None)
    ask("01712345678")
    seen = api.get("/v1/staff/overview").json()
    assert {name: queue["waiting"] for name, queue in seen["queues"].items()} == {
        "places": 0,
        "reports": 1,
        "questions": 1,
        "stories": 0,
    }
    assert seen["queues"]["reports"]["oldest"]
    assert len(seen["days"]) == 28
    assert (seen["places"], seen["days"][-1]["places"]) == (1, 1)


def test_the_console_is_closed_to_everyone_else(api: Api) -> None:
    for path in ("overview", "questions", "stories", "sign-ins", "money", "log"):
        assert api.get(f"/v1/staff/{path}").status_code in (401, 403)
    api.sign_in()
    for path in ("overview", "questions", "stories", "sign-ins", "money", "log"):
        assert api.get(f"/v1/staff/{path}").status_code == 403
    for path in ("people", "directory"):
        assert api.call("POST", f"/v1/staff/{path}", {}).status_code == 403
