from datetime import timedelta
from typing import Any

from django.contrib.auth.models import Group, User
from django.test import Client
from django.utils import timezone

from conftest import Api
from modules.analytics import pilot
from modules.analytics.models import SearchDay


def test_measures_come_from_real_rows_and_say_when_there_are_none(make_listing: Any) -> None:
    empty = {m.key: m for m in pilot.measures(timezone.now())}
    assert empty["active"].value == 0
    # Nothing to count yet is unknown, not 0%.
    assert empty["choice"].value is None
    assert empty["replied"].value is None
    assert empty["reviewHours"].value is None

    make_listing()
    make_listing(confirmed_at=timezone.now() - timedelta(days=6))
    client = Client()
    client.get("/v1/listings?type=seat")
    client.get("/v1/listings?type=flat")
    client.get("/v1/listings?type=seat&offset=20")  # the next page is not a new search
    client.get("/v1/listings")  # opening the page is not a search
    day = SearchDay.objects.get()
    assert (day.searches, day.with_choice) == (2, 0)
    found = {m.key: m for m in pilot.measures(timezone.now())}
    assert (found["active"].value, found["recent"].value) == (2, 50)
    assert (found["choice"].value, found["choice"].based_on) == (0, 2)


def test_only_staff_see_the_board(api: Api) -> None:
    api.sign_in()
    assert api.get("/v1/staff/pilot").status_code == 403
    staff = User.objects.create_user("sadia", is_staff=True)
    staff.groups.add(Group.objects.get(name="Reviewer"))
    api.client.force_login(staff)
    keys = [m["key"] for m in api.get("/v1/staff/pilot").json()["measures"]]
    assert keys[0] == "connections"
