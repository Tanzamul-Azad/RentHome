"""The console's People section: finding, contacting, suspending and giving roles."""

from typing import Any

import pytest
from django.utils import timezone

from conftest import Api, person, staff
from modules.audit.models import Entry
from modules.identity import services
from modules.identity.models import Account
from modules.identity.security import NO_CLIENT

pytestmark = pytest.mark.django_db

PEOPLE = "/v1/staff/people"


@pytest.fixture
def rafi(db: None) -> str:
    return person(
        "u-rafi", "Rafi", first_name_bn="রাফি", email="rafi@example.com", phone="01712345678"
    )


def find(api: Api, query: str, group: str = "all") -> list[str]:
    answer = api.call("POST", PEOPLE, {"query": query, "group": group})
    assert answer.status_code == 200
    return [found["id"] for found in answer.json()["people"]]


@pytest.mark.parametrize(
    "query",
    ["raf", "রাফি", "Rafi Test", "rafi@example", "01712", "+880 1712-345678", "০১৭১২", "u-rafi"],
)
def test_people_are_found_by_what_staff_have(api: Api, rafi: str, query: str) -> None:
    staff(api, "Support")
    assert rafi in find(api, query)
    assert find(api, "zzzz") == []


def test_contact_details_are_masked_until_asked_for_and_the_look_is_logged(
    api: Api, rafi: str
) -> None:
    staff(api, "Support")
    page = api.get(f"{PEOPLE}/{rafi}")
    assert page.json()["phoneMasked"] == "017•••••678"
    assert (page.json()["mayChangeAccess"], page.json()["mayChangeRole"]) == (True, False)
    assert "12345" not in page.content.decode()
    shown = api.call("POST", f"{PEOPLE}/{rafi}/contact")
    assert shown.json() == {"phone": "01712345678", "email": "rafi@example.com"}
    assert shown["Cache-Control"] == "no-store"
    look = Entry.objects.get(action="contact_seen")
    assert (look.actor, look.target) == ("u-support", rafi)


def access(api: Api, public_id: str, suspended: bool) -> Any:
    body = {"suspended": suspended, "reason": "Asked for money before a visit"}
    return api.call("POST", f"{PEOPLE}/{public_id}/access", body)


def test_suspending_is_reasoned_logged_and_undone(api: Api, rafi: str) -> None:
    staff(api, "Support")
    assert access(api, rafi, True).json()["suspended"] is True
    assert find(api, "", "suspended") == [rafi]
    assert access(api, rafi, True).json()["code"] == "ALREADY_DECIDED"
    assert access(api, rafi, False).json()["suspended"] is False
    notes = Entry.objects.filter(action="person_suspended").values_list("note", flat=True)
    assert list(notes) == ["Asked for money before a visit"]


def test_a_deleted_account_is_not_a_suspended_one(api: Api, rafi: str) -> None:
    services.delete_account(Account.objects.get(public_id=rafi).user, timezone.now(), NO_CLIENT)
    staff(api, "Support")
    assert find(api, "", "suspended") == []
    assert find(api, rafi) == []
    left = api.get(f"{PEOPLE}/{rafi}").json()
    assert (left["erased"], left["mayChangeAccess"], left["firstName"]) == (True, False, "")
    assert access(api, rafi, False).json()["code"] == "ERASED_ACCOUNT"
    names = {e["account"]: e["name"] for e in api.get("/v1/staff/sign-ins").json()["events"]}
    assert names[rafi] is None


def test_nobody_suspends_themselves_and_only_admins_suspend_staff(api: Api) -> None:
    person("u-other", "Other", email="other@example.com", role="Reviewer")
    staff(api, "Support")
    assert access(api, "u-support", True).json()["code"] == "OWN_ACCOUNT"
    assert access(api, "u-other", True).json()["code"] == "STAFF_ACCOUNT"
    assert access(api, "u-nobody", True).status_code == 404
    assert api.get(f"{PEOPLE}/u-other").json()["mayChangeAccess"] is False


def test_an_admin_gives_and_takes_a_role(api: Api, rafi: str) -> None:
    staff(api, "admin")
    path = f"{PEOPLE}/{rafi}/role"
    assert api.call("POST", path, {"role": "Finance"}).json()["role"] == "Finance"
    user = Account.objects.get(public_id=rafi).user
    assert user.is_staff
    assert not user.is_superuser
    assert user.has_perm("commerce.add_entry")
    assert set(find(api, "", "staff")) == {rafi, "u-admin"}
    assert api.call("POST", path, {"role": "none"}).json()["role"] == "none"
    user.refresh_from_db()
    assert not user.is_staff
    assert not user.groups.exists()
    own = api.call("POST", f"{PEOPLE}/u-admin/role", {"role": "none"})
    assert own.json()["code"] == "OWN_ACCOUNT"


@pytest.mark.parametrize("role", ["Reviewer", "Support", "Finance"])
def test_no_role_gives_roles(api: Api, rafi: str, role: str) -> None:
    staff(api, role)
    assert api.call("POST", f"{PEOPLE}/{rafi}/role", {"role": "admin"}).status_code == 403


def test_the_session_lists_the_sections_a_role_opens(api: Api) -> None:
    def sections() -> list[str]:
        found: list[str] = api.get("/v1/auth/session").json()["user"]["staff"]
        return found

    staff(api, "Reviewer")
    assert sections() == ["overview", "places", "reports"]
    Account.objects.get(public_id="u-reviewer").user.groups.clear()
    assert sections() == []


def test_sign_ins_show_a_network_and_never_an_address(api: Api) -> None:
    staff(api, "Support")
    events = api.get("/v1/staff/sign-ins").json()["events"]
    assert (events[0]["kind"], events[0]["name"]) == ("signed_in", "Support Test")
    assert events[0]["network"].endswith("/24")
