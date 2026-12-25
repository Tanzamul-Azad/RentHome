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
    assert not SearchDay.objects.exists()
    api = Api()
    for kind in ("seat", "flat", "seat"):
        assert (
            api.call(
                "POST", "/v1/search-impressions", {"filters": f"type={kind}"}, key=f"search-{kind}"
            ).status_code
            == 204
        )
    day = SearchDay.objects.get()
    assert (day.searches, day.with_choice) == (2, 0)
    found = {m.key: m for m in pilot.measures(timezone.now())}
    assert (found["active"].value, found["recent"].value) == (2, 50)
    assert (found["choice"].value, found["choice"].based_on) == (0, 2)


def test_no_automatic_credit_for_field_work(api: Api) -> None:
    from modules.analytics.models import PilotSample

    now = timezone.now()
    PilotSample.objects.create(
        week_ending=timezone.localdate(now),
        rechecked=4,
        stale=1,
        replies_reviewed=2,
        relevant=1,
        active_units=100,
        field_cost_taka=500,
        upheld_scams=1,
        joined=20,
        returned_week_two=6,
    )
    values = {m.key: m.value for m in pilot.measures(now)}
    assert [values[k] for k in ("stale", "relevant", "fieldCost", "scams", "returned")] == [
        25,
        50,
        5,
        10,
        30,
    ]
    assert all(m.value is None for m in pilot.measures(now + timedelta(days=8)) if m.key == "stale")


def test_only_staff_see_the_board(api: Api) -> None:
    api.sign_in()
    assert api.get("/v1/staff/pilot").status_code == 403
    staff = User.objects.create_user("sadia", is_staff=True)
    staff.groups.add(Group.objects.get(name="Reviewer"))
    api.client.force_login(staff)
    keys = [m["key"] for m in api.get("/v1/staff/pilot").json()["measures"]]
    assert keys[0] == "connections"
