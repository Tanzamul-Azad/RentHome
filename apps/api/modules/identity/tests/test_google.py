import base64
import json
from collections.abc import Callable
from datetime import timedelta
from typing import Any
from urllib.parse import parse_qs, urlsplit

import pytest
from django.contrib.auth.models import User
from django.utils import timezone

from common.problems import ApiProblem
from conftest import Api, person
from modules.identity import google, services
from modules.identity.models import SecurityEvent, SocialLogin

pytestmark = pytest.mark.django_db

CLIENT_ID = "test-client.apps.googleusercontent.com"
CALLBACK = "/v1/auth/social/google/callback"
Answer = Callable[..., None]


@pytest.fixture(autouse=True)
def _configured(settings: Any) -> None:
    settings.GOOGLE_CLIENT_ID = CLIENT_ID
    settings.GOOGLE_CLIENT_SECRET = "test-only"
    settings.SITE_URL = "https://bharaghor.test"


@pytest.fixture
def google_says(monkeypatch: pytest.MonkeyPatch) -> tuple[Answer, list[dict[str, str]]]:
    """Stands in for Google's token endpoint: set the claims it answers with, see what it got."""
    asked: list[dict[str, str]] = []

    def says(nonce: str, **claims: Any) -> None:
        values = {
            "iss": "https://accounts.google.com",
            "aud": CLIENT_ID,
            "exp": (timezone.now() + timedelta(hours=1)).timestamp(),
            "nonce": nonce,
            "sub": "1001",
            "email": "Nadia.Test@gmail.com",
            "email_verified": True,
            "given_name": "Nadia",
            **claims,
        }
        payload = base64.urlsafe_b64encode(json.dumps(values).encode()).rstrip(b"=").decode()

        def exchange(fields: dict[str, str]) -> dict[str, Any]:
            asked.append(fields)
            return {"id_token": f"header.{payload}.signature"}

        monkeypatch.setattr(google, "_exchange", exchange)

    return says, asked


def start(api: Api, next_path: str = "") -> dict[str, str]:
    """Begin a sign-in; returns the query Google's page is opened with."""
    response = api.call("POST", "/v1/auth/social/google", {"next": next_path})
    assert response.status_code == 200, response.content
    url = urlsplit(response.json()["url"])
    assert f"{url.scheme}://{url.netloc}{url.path}" == google.AUTHORIZE_URL
    return {name: values[0] for name, values in parse_qs(url.query).items()}


def come_back(api: Api, **query: str) -> dict[str, str]:
    """Return from Google; the query of our sign-in page the person lands on."""
    response = api.client.get(CALLBACK, query)
    assert response.status_code == 302
    assert response["Cache-Control"] == "no-store"
    landed = urlsplit(response["Location"])
    assert (landed.netloc, landed.path) == ("", "/en/signin")
    return {name: values[0] for name, values in parse_qs(landed.query).items()}


def signed_in(api: Api) -> Any:
    return api.get("/v1/auth/session").json()["user"]


def test_first_sign_in_makes_an_account_and_the_next_finds_it(
    api: Api, google_says: tuple[Answer, list[dict[str, str]]]
) -> None:
    says, asked = google_says
    sent = start(api, "/en/listing/s-104")
    assert sent["redirect_uri"] == "https://bharaghor.test/api/v1/auth/social/google/callback"
    assert sent["code_challenge_method"] == "S256"
    assert "test-only" not in json.dumps(sent)
    says(sent["nonce"])
    landed = come_back(api, state=sent["state"], code="one-time")
    assert landed == {"google": "done", "next": "/en/listing/s-104"}
    first = signed_in(api)
    assert first["email"] == "nadia.test@gmail.com"
    assert first["firstName"] == "Nadia"
    assert first["profileComplete"] is False
    assert asked[0]["code"] == "one-time"
    assert SecurityEvent.objects.filter(method="google", kind="signed_in").count() == 1

    api.call("POST", "/v1/auth/signout")
    # Their Google email has changed since: it is still the same person.
    sent = start(api)
    says(sent["nonce"], email="nadia.new@gmail.com")
    assert come_back(api, state=sent["state"], code="again") == {"google": "done"}
    assert signed_in(api)["id"] == first["id"]
    assert User.objects.count() == 1


def test_it_joins_the_account_with_the_same_gmail_address(
    api: Api, google_says: tuple[Answer, list[dict[str, str]]]
) -> None:
    person("u-sample-nadia", "Nadia", email="nadia.test@gmail.com")
    sent = start(api)
    google_says[0](sent["nonce"])
    come_back(api, state=sent["state"], code="x")
    assert signed_in(api)["id"] == "u-sample-nadia"
    assert SocialLogin.objects.get().subject == "1001"


@pytest.mark.parametrize(
    "claims",
    [
        {"email": "nadia@example.com"},
        {"email_verified": False},
        {"email": ""},
    ],
)
def test_an_address_google_does_not_run_is_not_trusted(
    api: Api, google_says: tuple[Answer, list[dict[str, str]]], claims: dict[str, Any]
) -> None:
    person("u-sample-nadia", "Nadia", email="nadia@example.com")
    sent = start(api)
    google_says[0](sent["nonce"], **claims)
    landed = come_back(api, state=sent["state"], code="x")
    assert landed["google"] == "email"
    assert signed_in(api) is None


def test_a_workspace_address_is_trusted(
    api: Api, google_says: tuple[Answer, list[dict[str, str]]]
) -> None:
    sent = start(api)
    google_says[0](sent["nonce"], email="rafi@office.example", hd="office.example")
    come_back(api, state=sent["state"], code="x")
    assert signed_in(api)["email"] == "rafi@office.example"


def test_a_second_google_account_cannot_take_over_the_first(db: None) -> None:
    now = timezone.now()
    one = google.GooglePerson(subject="1", email="nadia.test@gmail.com", first_name="Nadia")
    services.google_user(one, "en", now)
    two = google.GooglePerson(subject="2", email="nadia.test@gmail.com", first_name="Other")
    with pytest.raises(ApiProblem) as refused:
        services.google_user(two, "en", now)
    assert refused.value.problem_code == "EMAIL_NOT_VOUCHED"


@pytest.mark.parametrize(
    "claims",
    [
        {"aud": "another-app"},
        {"iss": "https://evil.example"},
        {"exp": 1},
        {"nonce": "from-another-sign-in"},
        {"sub": ""},
    ],
)
def test_a_token_that_fails_a_check_signs_nobody_in(
    api: Api, google_says: tuple[Answer, list[dict[str, str]]], claims: dict[str, Any]
) -> None:
    sent = start(api)
    google_says[0](**{"nonce": sent["nonce"], **claims})
    assert come_back(api, state=sent["state"], code="x")["google"] == "failed"
    assert signed_in(api) is None


def test_the_answer_must_come_back_to_the_browser_that_asked(
    api: Api, google_says: tuple[Answer, list[dict[str, str]]]
) -> None:
    says, asked = google_says
    assert come_back(api, state="made-up", code="x")["google"] == "failed"
    sent = start(api)
    says(sent["nonce"])
    assert come_back(api, state="made-up", code="x")["google"] == "failed"
    # That used the sign-in up: the right state no longer works either.
    assert come_back(api, state=sent["state"], code="x")["google"] == "failed"
    assert asked == []


def test_an_old_sign_in_no_longer_counts(
    api: Api, google_says: tuple[Answer, list[dict[str, str]]], monkeypatch: pytest.MonkeyPatch
) -> None:
    sent = start(api)
    google_says[0](sent["nonce"])
    monkeypatch.setattr(google, "FLOW_TTL", timedelta(seconds=-1))
    assert come_back(api, state=sent["state"], code="x")["google"] == "failed"


def test_cancelling_keeps_the_page_they_came_from(api: Api) -> None:
    sent = start(api, "/en/saved")
    landed = come_back(api, state=sent["state"], error="access_denied")
    assert landed == {"google": "cancelled", "next": "/en/saved"}


def test_google_being_down_is_said_plainly(api: Api, monkeypatch: pytest.MonkeyPatch) -> None:
    def down(*args: Any, **kwargs: Any) -> None:
        raise TimeoutError

    monkeypatch.setattr(google, "urlopen", down)
    sent = start(api)
    assert come_back(api, state=sent["state"], code="x")["google"] == "failed"


def test_a_suspended_person_is_told_and_a_deleted_one_starts_afresh(
    api: Api, google_says: tuple[Answer, list[dict[str, str]]]
) -> None:
    says, _ = google_says
    sent = start(api)
    says(sent["nonce"])
    come_back(api, state=sent["state"], code="x")
    first = signed_in(api)["id"]
    services.set_suspended(first, True, "staff", timezone.now())
    sent = start(api)
    says(sent["nonce"])
    assert come_back(api, state=sent["state"], code="x")["google"] == "suspended"

    services.set_suspended(first, False, "staff", timezone.now())
    sent = start(api)
    says(sent["nonce"])
    come_back(api, state=sent["state"], code="x")
    assert api.call("DELETE", "/v1/me").status_code == 204
    assert not SocialLogin.objects.exists()
    sent = start(api)
    says(sent["nonce"])
    come_back(api, state=sent["state"], code="x")
    assert signed_in(api)["id"] != first


def test_only_ways_that_work_are_offered(api: Api, settings: Any) -> None:
    assert api.get("/v1/auth/methods").json() == {"methods": ["sms", "google", "email"]}
    settings.GOOGLE_CLIENT_SECRET = ""
    settings.SMS_BACKEND = "disabled"
    assert api.get("/v1/auth/methods").json() == {"methods": ["email"]}
    settings.EMAIL_BACKEND = "django.core.mail.backends.console.EmailBackend"
    assert api.get("/v1/auth/methods").json() == {"methods": []}
    refused = api.call("POST", "/v1/auth/social/google", {"next": ""})
    assert refused.json() == {"status": 503, "code": "PROVIDER_FAILED"}
