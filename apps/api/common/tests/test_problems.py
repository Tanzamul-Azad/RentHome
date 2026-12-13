import pytest
from django.test import Client
from rest_framework import exceptions

from common.problems import _field_errors, problem_exception_handler

pytestmark = pytest.mark.django_db


def test_unknown_paths_answer_in_problem_json(client: Client) -> None:
    response = client.get("/v1/no-such-thing")
    assert response.status_code == 404
    assert response["Content-Type"] == "application/problem+json"
    assert response.json() == {"status": 404, "code": "NOT_FOUND"}


def test_a_wrong_method_has_a_stable_code(client: Client) -> None:
    response = client.post("/v1/listings", {}, content_type="application/json")
    assert response.status_code == 405
    assert response["Content-Type"] == "application/problem+json"
    assert response.json()["code"] == "METHOD_NOT_ALLOWED"


def test_unexpected_errors_hide_details_and_give_a_reference() -> None:
    response = problem_exception_handler(RuntimeError("database password is hunter2"), {})
    assert response is not None
    assert response.status_code == 500
    assert response.data["code"] == "SERVER_ERROR"
    assert len(response.data["ref"]) == 10
    assert "hunter2" not in str(response.data)


def test_validation_errors_become_field_codes() -> None:
    error = exceptions.ValidationError(
        {"phone": ["Enter a valid number."], "photos": [{"kind": ["Bad kind."]}]}
    )
    assert _field_errors(error.detail) == [
        {"field": "phone", "code": "invalid"},
        {"field": "photos.0.kind", "code": "invalid"},
    ]


def test_rate_limits_say_when_to_retry() -> None:
    response = problem_exception_handler(exceptions.Throttled(wait=12.2), {})
    assert response is not None
    assert response.data == {"status": 429, "code": "RATE_LIMITED", "retryAfter": 13}


def test_health_checks_the_database(client: Client) -> None:
    assert client.get("/v1/health").json() == {"status": "ok"}
