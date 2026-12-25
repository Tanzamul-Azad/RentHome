"""The staff log: written by every staff action, read by admins, changed by nobody."""

import pytest
from django.contrib.auth.models import User
from django.db import DatabaseError, transaction
from django.test import Client

from conftest import Api, staff
from modules.audit import services
from modules.audit.models import Action, Entry

pytestmark = pytest.mark.django_db


def test_nobody_changes_or_deletes_an_entry() -> None:
    services.record("u-staff", Action.CONTACT_SEEN, "u-rafi")
    with pytest.raises(DatabaseError), transaction.atomic():
        Entry.objects.update(note="something else")
    with pytest.raises(DatabaseError), transaction.atomic():
        Entry.objects.all().delete()
    assert Entry.objects.get().note == ""


def test_the_log_is_read_a_page_at_a_time_and_by_action(api: Api) -> None:
    staff(api, "admin")
    for n in range(31):
        services.record("u-admin", Action.PLACE_APPROVED, f"t-{n}")
    services.record("", Action.ROLE_CHANGED, "u-rafi", "Support")
    first = api.get("/v1/staff/log?action=place_approved").json()
    assert [entry["target"] for entry in first["entries"]][:2] == ["t-30", "t-29"]
    assert first["entries"][0]["actorName"] == "Admin Test"
    older = api.get(f"/v1/staff/log?action=place_approved&before={first['next']}").json()
    assert [entry["target"] for entry in older["entries"]] == ["t-0"]
    assert older["next"] is None
    assert api.get("/v1/staff/log").json()["entries"][0]["actorName"] is None


def test_a_line_about_a_person_gives_their_name(api: Api) -> None:
    staff(api, "admin")
    services.record("u-admin", Action.PLACE_APPROVED, "p-1")
    services.record("u-admin", Action.CONTACT_SEEN, "u-admin")
    about_person, about_place = api.get("/v1/staff/log").json()["entries"]
    assert about_person["targetName"] == "Admin Test"
    assert about_place["targetName"] is None


@pytest.mark.parametrize("query", ["action=nothing", "before=abc"])
def test_a_wrong_filter_is_refused(api: Api, query: str) -> None:
    staff(api, "admin")
    assert api.get(f"/v1/staff/log?{query}").status_code == 400


@pytest.mark.parametrize("role", ["Reviewer", "Support", "Finance"])
def test_only_admins_read_the_log(api: Api, role: str) -> None:
    staff(api, role)
    assert api.get("/v1/staff/log").status_code == 403


def test_a_change_in_django_admin_is_logged_too(admin_client: Client) -> None:
    user = User.objects.create_user("u-changed", "changed@example.com")
    page = f"/admin/auth/user/{user.pk}/password/"
    new = {"password1": "long-enough-test-1", "password2": "long-enough-test-1"}
    assert admin_client.post(page, {**new, "usable_password": "true"}).status_code == 302
    entry = Entry.objects.get(action=Action.ADMIN_CHANGED)
    assert entry.target == f"user {user.pk}"
    assert "long-enough" not in entry.note
