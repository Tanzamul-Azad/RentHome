"""The person's own settings: reading and changing what they told us."""

import pytest

from conftest import Api
from modules.identity.models import Account

pytestmark = pytest.mark.django_db

EDIT = {
    "firstName": "Mitu",
    "lastName": "Akter",
    "intent": "find",
    "gender": "woman",
    "occupation": "student",
    "institution": "East West University",
    "language": "bn",
}


def test_only_the_person_reads_their_details(api: Api) -> None:
    assert api.get("/v1/me").status_code == 401
    api.sign_in("01812345678")
    details = api.get("/v1/me").json()
    assert details["phoneMasked"] == "018•••••678"
    assert details["google"] is False
    assert details["preferences"] == {
        "categories": [],
        "areas": [],
        "maxBudget": None,
        "moveIn": None,
    }


def test_a_change_is_kept_and_a_stale_form_is_refused(api: Api) -> None:
    user = api.sign_in("01812345678")["user"]
    Account.objects.filter(public_id=user["id"]).update(first_name="Rafi", first_name_bn="রাফি")
    version = api.get("/v1/me").json()["version"]
    changed = api.call("PATCH", "/v1/me", {**EDIT, "version": version}, key="account-edit-1")
    assert changed.status_code == 200
    assert changed.json() == api.get("/v1/me").json()
    assert {name: changed.json()[name] for name in EDIT} == EDIT
    # The old name in Bangla script goes with the old name.
    assert Account.objects.get(public_id=user["id"]).first_name_bn == ""

    stale = api.call("PATCH", "/v1/me", {**EDIT, "firstName": "X", "version": version})
    assert stale.status_code == 409
    assert stale.json()["code"] == "VERSION_CONFLICT"
    assert api.get("/v1/me").json()["firstName"] == "Mitu"


def test_a_name_is_required(api: Api) -> None:
    api.sign_in()
    version = api.get("/v1/me").json()["version"]
    refused = api.call("PATCH", "/v1/me", {**EDIT, "firstName": " ", "version": version})
    assert refused.status_code == 400
