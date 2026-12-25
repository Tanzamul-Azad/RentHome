from datetime import timedelta
from typing import Any

import pytest
from django.core import mail
from django.utils import timezone

from conftest import Api, person
from modules.identity.models import CodeChallenge

pytestmark = pytest.mark.django_db(transaction=True)


def test_a_new_number_signs_up_and_a_second_sign_in_finds_the_same_account(api: Api) -> None:
    first = api.sign_in("01812345678")
    assert first["isNew"] is True
    assert first["user"]["phoneMasked"] == "018•••••678"
    assert first["user"]["profileComplete"] is False
    assert api.get("/v1/auth/session").json()["user"]["id"] == first["user"]["id"]

    assert api.call("POST", "/v1/auth/signout").status_code == 204
    assert api.get("/v1/auth/session").json() == {"user": None}

    CodeChallenge.objects.update(created_at=timezone.now() - timedelta(minutes=2))
    again = api.sign_in("018 1234 5678")
    assert again == {**first, "isNew": False}


def test_wrong_codes_count_down_then_lock(api: Api) -> None:
    body = {"channel": "sms", "to": "01812345678"}
    api.call("POST", "/v1/auth/otp/request", body)
    for left in (4, 3, 2, 1):
        response = api.call("POST", "/v1/auth/otp/verify", {**body, "code": "111111"})
        assert response.json() == {"status": 400, "code": "WRONG_CODE", "attemptsLeft": left}
    locked = api.call("POST", "/v1/auth/otp/verify", {**body, "code": "111111"})
    assert locked.status_code == 429
    assert locked.json()["code"] == "TOO_MANY_ATTEMPTS"
    # Even the right code waits for the lock.
    assert api.call("POST", "/v1/auth/otp/verify", {**body, "code": "123456"}).status_code == 429


def test_resend_waits_and_an_old_code_expires(api: Api) -> None:
    body = {"channel": "sms", "to": "01812345678"}
    assert api.call("POST", "/v1/auth/otp/request", body).json() == {
        "expiresIn": 300,
        "resendIn": 60,
    }
    again = api.call("POST", "/v1/auth/otp/request", body).json()
    assert again["code"] == "RATE_LIMITED"
    assert 0 < again["retryAfter"] <= 60

    CodeChallenge.objects.update(expires_at=timezone.now() - timedelta(seconds=1))
    expired = api.call("POST", "/v1/auth/otp/verify", {**body, "code": "123456"})
    assert expired.json() == {"status": 400, "code": "CODE_EXPIRED"}


def test_codes_are_random_and_stored_only_as_a_hash(api: Api, settings: Any) -> None:
    settings.AUTH_TEST_CODE = ""
    api.call("POST", "/v1/auth/otp/request", {"channel": "email", "to": "Rina@Example.com"})
    sent = mail.outbox[-1].body
    code = sent.split()[0]
    assert code.isdigit()
    assert len(code) == 6
    challenge = CodeChallenge.objects.get()
    assert challenge.destination == "rina@example.com"
    assert code not in challenge.code_hash
    verified = api.call(
        "POST", "/v1/auth/otp/verify", {"channel": "email", "to": "rina@example.com", "code": code}
    )
    assert verified.json()["user"]["email"] == "rina@example.com"


def test_bad_input_and_missing_protections_are_refused(api: Api) -> None:
    bad = api.call("POST", "/v1/auth/otp/request", {"channel": "sms", "to": "12345"})
    assert bad.json() == {"status": 400, "code": "INVALID_INPUT"}
    no_key = api.client.post(
        "/v1/auth/otp/request",
        {"channel": "sms", "to": "01812345678"},
        content_type="application/json",
        headers={"X-CSRFToken": api.client.cookies["csrftoken"].value},
    )
    assert no_key.json()["code"] == "IDEMPOTENCY_KEY_REQUIRED"
    no_csrf = api.client.post(
        "/v1/auth/otp/request",
        {"channel": "sms", "to": "01812345678"},
        content_type="application/json",
        headers={"Idempotency-Key": "abcdefgh12"},
    )
    assert no_csrf.json() == {"status": 403, "code": "CSRF_FAILED"}


def test_password_sign_in(api: Api) -> None:
    person("u-sample-nadia", "Nadia", email="nadia@example.com", password="pw-test-only")
    wrong = api.call(
        "POST", "/v1/auth/password", {"email": "nadia@example.com", "password": "nope"}
    )
    assert wrong.json() == {"status": 400, "code": "INVALID_CREDENTIALS"}
    unknown = api.call(
        "POST", "/v1/auth/password", {"email": "nobody@example.com", "password": "x"}
    )
    assert unknown.json() == wrong.json()
    right = api.call(
        "POST", "/v1/auth/password", {"email": "NADIA@example.com", "password": "pw-test-only"}
    )
    assert right.json()["user"]["firstName"] == "Nadia"


PROFILE = {
    "firstName": "Rafi",
    "lastName": "",
    "intent": "find",
    "gender": "unsaid",
    "occupation": "student",
    "institution": "East West University",
    "adult": True,
    "terms": True,
}


def test_profile_and_preferences(api: Api) -> None:
    assert api.call("POST", "/v1/me/profile", PROFILE).status_code == 401
    api.sign_in()
    saved = api.call("POST", "/v1/me/profile", PROFILE, key="profile-1").json()
    assert saved["user"]["firstName"] == "Rafi"
    assert saved["user"]["profileComplete"] is True
    # A retry with the same key answers the same.
    assert api.call("POST", "/v1/me/profile", PROFILE, key="profile-1").json() == saved

    minor = api.call("POST", "/v1/me/profile", {**PROFILE, "adult": False})
    assert minor.json()["errors"] == [{"field": "adult", "code": "required"}]

    preferences = {
        "categories": ["seat"],
        "areas": ["rampura"],
        "maxBudget": 7000,
        "moveIn": "now",
    }
    kept = api.call("POST", "/v1/me/preferences", preferences).json()
    assert kept["preferences"] == preferences
    assert kept["gender"] == PROFILE["gender"]
    assert api.get("/v1/me").json() == kept
    # Their answers come back as the search every page can open.
    assert kept["search"] == "type=seat&area=rampura&max=7000&by=now"
    assert api.get("/v1/auth/session").json()["user"]["search"] == kept["search"]


def test_the_search_of_someone_with_several_answers(api: Api) -> None:
    api.sign_in()
    api.call("POST", "/v1/me/profile", {**PROFILE, "gender": "woman"})
    answers = {
        "categories": ["seat", "room"],
        "areas": ["dhanmondi", "mohammadpur"],
        "maxBudget": None,
        "moveIn": "later",
    }
    kept = api.call("POST", "/v1/me/preferences", answers).json()
    assert kept["search"] == "type=seat,room&area=dhanmondi,mohammadpur&women=open"
