from datetime import timedelta
from typing import Any

import pytest
from django.contrib.auth.models import Group, User
from django.core.management import CommandError, call_command
from django.utils import timezone

from conftest import Api, MakeListing, person
from modules.discovery.models import SavedPlace
from modules.identity import services
from modules.identity.models import CodeChallenge, EventKind, SecurityEvent

pytestmark = pytest.mark.django_db


def _password(api: Api, password: str) -> Any:
    return api.call(
        "POST", "/v1/auth/password", {"email": "rafi@example.com", "password": password}
    )


def test_ten_wrong_passwords_lock_password_sign_in_for_the_window(api: Api) -> None:
    person("u-rafi", "Rafi", email="rafi@example.com", password="right-pw-test")
    for _ in range(10):
        assert _password(api, "wrong").json()["code"] == "INVALID_CREDENTIALS"
    locked = _password(api, "right-pw-test")
    assert locked.status_code == 429
    assert locked.json()["code"] == "TOO_MANY_ATTEMPTS"
    assert 0 < locked.json()["retryAfter"] <= 900
    assert SecurityEvent.objects.filter(account="u-rafi", kind=EventKind.LOCKED).exists()


def test_sign_ins_are_logged_with_a_network_prefix_only(api: Api) -> None:
    person("u-rafi", "Rafi", email="rafi@example.com", password="right-pw-test")
    assert _password(api, "right-pw-test").status_code == 200
    event = SecurityEvent.objects.get(account="u-rafi", kind=EventKind.SIGNED_IN)
    assert event.method == "password"
    assert event.network == "127.0.0.0/24"


def test_a_suspended_lister_cannot_sign_in_and_their_places_leave_search(
    api: Api, make_listing: MakeListing
) -> None:
    listing = make_listing()
    services.set_suspended("u-test-lister", True, "support@example.com", timezone.now())
    assert api.get(f"/v1/listings/{listing.public_id}").status_code == 404
    services.set_suspended("u-test-lister", False, "support@example.com", timezone.now())
    assert api.get(f"/v1/listings/{listing.public_id}").status_code == 200

    person("u-rafi", "Rafi", email="rafi@example.com", password="right-pw-test")
    services.set_suspended("u-rafi", True, "support@example.com", timezone.now())
    refused = _password(api, "right-pw-test")
    assert refused.status_code == 403
    assert refused.json()["code"] == "ACCOUNT_SUSPENDED"


def test_deleting_an_account_erases_it_and_its_lists(api: Api, make_listing: MakeListing) -> None:
    listing = make_listing()
    user = api.sign_in("01812345678")["user"]
    api.call("PUT", f"/v1/me/saved/{listing.public_id}")
    assert api.call("DELETE", "/v1/me").status_code == 204
    assert api.get("/v1/auth/session").json() == {"user": None}
    assert not SavedPlace.objects.filter(account=user["id"]).exists()
    CodeChallenge.objects.update(created_at=timezone.now() - timedelta(minutes=2))
    again = Api().sign_in("01812345678")
    assert again["isNew"] is True
    assert again["user"]["id"] != user["id"]


def test_staff_roles_exist_after_migrate() -> None:
    reviewer = Group.objects.get(name="Reviewer")
    assert reviewer.permissions.filter(codename="change_report").exists()
    assert not reviewer.permissions.filter(codename="delete_listing").exists()
    assert (
        Group.objects.get(name="Support").permissions.filter(codename="view_securityevent").exists()
    )


def test_an_account_that_signs_in_is_made_admin_and_put_back() -> None:
    person("u-rafi", "Rafi", email="rafi@example.com")
    call_command("make_admin", "Rafi@example.com")
    user = User.objects.get(email="rafi@example.com")
    assert user.is_staff
    assert user.is_superuser
    call_command("make_admin", "rafi@example.com", "--remove")
    user.refresh_from_db()
    assert not user.is_staff
    assert not user.is_superuser
    with pytest.raises(CommandError):
        call_command("make_admin", "nobody@example.com")
