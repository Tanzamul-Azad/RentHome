"""The second step at sign-in for staff: an authenticator app's code opens the console."""

import base64
from datetime import datetime, timedelta
from io import StringIO
from typing import Any

import pytest
from django.core.management import call_command
from django.utils import timezone

from conftest import Api, staff
from modules.audit.models import Entry
from modules.identity import second_step
from modules.identity.models import SecondStep, SecurityEvent

pytestmark = pytest.mark.django_db

STEP = "/v1/staff/second-step"
LOG = "/v1/staff/log"


@pytest.fixture(autouse=True)
def on(settings: Any) -> None:
    settings.STAFF_SECOND_STEP = True


def code(key: str, now: datetime) -> str:
    return second_step.code_at(base64.b32decode(key), second_step.counter_at(now))


def test_the_codes_are_those_of_the_standard() -> None:
    # RFC 6238, appendix B (SHA-1), last six digits.
    secret = b"12345678901234567890"
    assert second_step.code_at(secret, 59 // 30) == "287082"
    assert second_step.code_at(secret, 1111111109 // 30) == "081804"


def test_staff_set_the_app_up_once_and_the_console_opens(api: Api) -> None:
    account = staff(api, "admin")
    assert api.get(LOG).json()["code"] == "SECOND_STEP_NEEDED"
    assert api.call("POST", "/v1/staff/people/u-x/role", {"role": "none"}).status_code == 403

    asked = api.get(STEP)
    assert asked["Cache-Control"] == "no-store"
    key = asked.json()["key"]
    assert key in asked.json()["link"]
    assert "issuer=Find%20Space" in asked.json()["link"]
    assert SecondStep.objects.get().salt not in asked.content.decode()

    now = timezone.now()
    assert api.call("POST", STEP, {"code": "12345"}).status_code == 400
    passed = api.call("POST", STEP, {"code": code(key, now)})
    assert passed.json() == {"passed": True, "ready": True, "key": None, "link": None}
    assert api.get(LOG).status_code == 200
    assert Entry.objects.get(action="second_step_set").actor == account

    # The same code does not work twice, and a new sign-in needs a new one.
    api.call("POST", "/v1/auth/signout")
    other = Api()
    to = {"channel": "email", "to": "admin@example.com"}
    from modules.identity.models import CodeChallenge

    CodeChallenge.objects.all().delete()
    other.call("POST", "/v1/auth/otp/request", to)
    other.call("POST", "/v1/auth/otp/verify", {**to, "code": "123456"})
    assert other.get(STEP).json() == {"passed": False, "ready": True, "key": None, "link": None}
    assert other.call("POST", STEP, {"code": code(key, now)}).json()["code"] == "WRONG_CODE"
    later = now + timedelta(seconds=30)
    assert other.call("POST", STEP, {"code": code(key, later)}).status_code == 200


def test_it_lasts_a_working_day(api: Api) -> None:
    staff(api, "Reviewer")
    key = api.get(STEP).json()["key"]
    api.call("POST", STEP, {"code": code(key, timezone.now())})
    session = api.client.session
    session["second_step_at"] = (timezone.now() - timedelta(hours=13)).timestamp()
    session.save()
    assert api.get("/v1/staff/places").json()["code"] == "SECOND_STEP_NEEDED"


def test_wrong_codes_lock_the_step_and_not_the_password(api: Api, settings: Any) -> None:
    account = staff(api, "admin")
    api.get(STEP)
    for _ in range(settings.AUTH_PASSWORD_FAILURES):
        assert api.call("POST", STEP, {"code": "000000"}).status_code == 400
    locked = api.call("POST", STEP, {"code": "000000"})
    assert (locked.status_code, locked.json()["code"]) == (429, "TOO_MANY_ATTEMPTS")
    assert SecurityEvent.objects.filter(account=account, kind="locked", method="app").exists()

    from modules.identity import security

    assert security.failure_lock(account, "password", timezone.now()) is None


def test_a_lost_phone_starts_again(api: Api) -> None:
    staff(api, "admin")
    first = api.get(STEP).json()["key"]
    api.call("POST", STEP, {"code": code(first, timezone.now())})
    call_command("reset_second_step", "admin@example.com", stdout=StringIO())
    session = api.client.session
    del session["second_step_at"]
    session.save()
    assert api.get(STEP).json()["key"] not in (None, first)


def test_only_staff_have_one_and_django_admin_asks_too(api: Api) -> None:
    api.sign_in()
    assert api.get(STEP).status_code == 403
    staff(api, "admin")
    assert api.get("/admin/").status_code == 302
    key = api.get(STEP).json()["key"]
    api.call("POST", STEP, {"code": code(key, timezone.now())})
    assert api.get("/admin/").status_code == 200
