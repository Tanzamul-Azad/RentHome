"""The money book: written once, undone by a second entry, never edited."""

from datetime import date, timedelta
from typing import Any

import pytest
from django.db import DatabaseError, transaction
from django.utils import timezone

from conftest import Api, staff
from modules.audit.models import Entry as LogEntry
from modules.commerce import services
from modules.commerce.models import Entry

pytestmark = pytest.mark.django_db

BOOK = "/v1/staff/money"


def write(api: Api, **changes: Any) -> Any:
    body = {
        "kind": "income",
        "category": "sponsor",
        "amount": 3000,
        "method": "bkash",
        "note": "Banner on the Rampura page",
        "happenedOn": timezone.localdate().isoformat(),
    }
    return api.call("POST", BOOK, {**body, **changes})


def test_a_month_adds_up_and_a_reversal_takes_away(api: Api) -> None:
    staff(api, "Finance")
    kept = write(api).json()
    wrong = write(api, amount=500).json()
    write(api, kind="expense", category="messages", amount=1200)
    undone = api.call("POST", f"{BOOK}/{wrong['reference']}/reverse", {"reason": "Typed twice"})
    assert undone.status_code == 201
    book = api.get(BOOK).json()
    assert (book["income"], book["expense"]) == (3000, 1200)
    assert book["categories"] == [
        {"kind": "income", "category": "sponsor", "amount": 3000},
        {"kind": "expense", "category": "messages", "amount": 1200},
    ]
    assert len(book["months"]) == 6
    assert book["months"][-1] == {"month": book["month"], "income": 3000, "expense": 1200}
    entries = {entry["reference"]: entry for entry in book["entries"]}
    assert len(entries) == 4
    assert entries[kept["reference"]]["reversed"] is False
    assert entries[wrong["reference"]]["reversed"] is True
    assert entries[undone.json()["reference"]]["reverses"] == wrong["reference"]
    assert LogEntry.objects.filter(action="money_reversed", note="Typed twice").count() == 1


def test_an_entry_is_undone_once_and_an_undo_never(api: Api) -> None:
    staff(api, "Finance")
    entry = write(api).json()["reference"]
    undo = api.call("POST", f"{BOOK}/{entry}/reverse", {"reason": "Wrong day"}).json()["reference"]
    for reference in (entry, undo):
        again = api.call("POST", f"{BOOK}/{reference}/reverse", {"reason": "Again"})
        assert again.json()["code"] == "ALREADY_DECIDED"
    assert api.call("POST", f"{BOOK}/M-0/reverse", {"reason": "None"}).status_code == 404


def test_the_same_tap_twice_is_written_once(api: Api) -> None:
    staff(api, "Finance")
    body = {
        "kind": "expense",
        "category": "hosting",
        "amount": 900,
        "method": "card",
        "note": "",
        "happenedOn": timezone.localdate().isoformat(),
    }
    first = api.call("POST", BOOK, body, key="one-tap-0001").json()
    assert api.call("POST", BOOK, body, key="one-tap-0001").json() == first
    assert Entry.objects.count() == 1


def test_the_database_refuses_an_edit(api: Api) -> None:
    staff(api, "Finance")
    write(api)
    with pytest.raises(DatabaseError), transaction.atomic():
        Entry.objects.update(amount=1)
    with pytest.raises(DatabaseError), transaction.atomic():
        Entry.objects.all().delete()


@pytest.mark.parametrize(
    ("changes", "field"),
    [
        ({"amount": 0}, "amount"),
        ({"category": "hosting"}, "category"),
        ({"happenedOn": (date.today() + timedelta(days=2)).isoformat()}, "happenedOn"),  # noqa: DTZ011
        ({"happenedOn": "2020-01-01"}, "happenedOn"),
    ],
)
def test_what_an_entry_needs(api: Api, changes: dict[str, Any], field: str) -> None:
    staff(api, "Finance")
    refused = write(api, **changes)
    assert refused.status_code == 400
    assert [error["field"] for error in refused.json()["errors"]] == [field]


def test_the_six_months_cross_a_new_year() -> None:
    months = [row["month"] for row in services.book(date(2027, 2, 1))["months"]]
    assert months == ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"]


def test_the_file_never_runs_a_formula(api: Api) -> None:
    staff(api, "Finance")
    write(api, note="=HYPERLINK(1)")
    file = api.get(f"{BOOK}/export")
    assert file["Content-Type"] == "text/csv; charset=utf-8"
    assert "'=HYPERLINK(1)" in file.content.decode()
    assert api.get(f"{BOOK}/export?month=2026-13").status_code == 400


@pytest.mark.parametrize("role", ["Reviewer", "Support"])
def test_money_is_closed_to_other_roles(api: Api, role: str) -> None:
    staff(api, role)
    assert api.get(BOOK).status_code == 403
    assert write(api).status_code == 403
    assert api.get(f"{BOOK}/export").status_code == 403
