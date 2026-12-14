import pytest

from conftest import Api, MakeListing
from modules.trust.models import Report

pytestmark = pytest.mark.django_db


def test_anyone_can_report_a_listing_once_per_action(api: Api, make_listing: MakeListing) -> None:
    make_listing(public_id="s-1")
    body = {"listing": "s-1", "reason": "taken", "details": " Rented last week "}
    first = api.call("POST", "/v1/reports", body, key="report-key-1")
    assert first.status_code == 201
    again = api.call("POST", "/v1/reports", body, key="report-key-1")
    assert again.json() == first.json()
    report = Report.objects.get()
    assert report.reference == first.json()["reference"]
    assert report.details == "Rented last week"
    assert report.reporter == ""


def test_an_unknown_listing_or_reason_is_refused(api: Api) -> None:
    unknown = api.call("POST", "/v1/reports", {"listing": "nope", "reason": "taken", "details": ""})
    assert unknown.json()["errors"] == [{"field": "listing", "code": "not_found"}]
    reason = api.call("POST", "/v1/reports", {"listing": "nope", "reason": "x", "details": ""})
    assert reason.status_code == 400
