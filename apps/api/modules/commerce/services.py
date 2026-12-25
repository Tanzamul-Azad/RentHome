"""The money book and owner listing fees."""

import csv
from collections import defaultdict
from dataclasses import dataclass
from datetime import date, datetime
from io import StringIO
from typing import Any

from django.db import transaction
from django.db.models import Q, Sum
from django.db.models.functions import TruncMonth

from common.problems import ApiProblem
from modules.audit import services as audit
from modules.identity import services as identity

from .checkout import cleared as cleared
from .checkout import fees as fees
from .checkout import require_fee as require_fee
from .models import Entry, Fee, Kind

TREND = 6


@dataclass(frozen=True)
class Amount:
    kind: str
    category: str
    amount: int
    method: str
    note: str
    happened_on: date


def record(new: Amount, by: str, now: datetime) -> dict[str, Any]:
    with transaction.atomic():
        entry = Entry.objects.create(
            kind=new.kind,
            category=new.category,
            amount=new.amount,
            method=new.method,
            note=new.note,
            happened_on=new.happened_on,
            recorded_by=by,
            recorded_at=now,
        )
        audit.record(
            by, audit.Action.MONEY_RECORDED, entry.reference, f"{new.kind} {new.amount} {new.note}"
        )
    return _json([entry])[0]


@transaction.atomic
def reverse(reference: str, reason: str, by: str, now: datetime) -> dict[str, Any]:
    """Undo an entry with a second one of the same amount, in the same month as the first."""
    entry = Entry.objects.select_for_update().filter(reference=reference).first()
    if entry is None:
        raise ApiProblem(404, "NOT_FOUND")
    if Fee.objects.filter(receipt=entry).exists() and by != "gateway":
        raise ApiProblem(409, "PROVIDER_REFUND_REQUIRED")
    if entry.reverses_id or Entry.objects.filter(reverses=entry).exists():
        raise ApiProblem(409, "ALREADY_DECIDED")
    undo = Entry.objects.create(
        kind=entry.kind,
        category=entry.category,
        amount=entry.amount,
        method=entry.method,
        note=reason,
        happened_on=entry.happened_on,
        reverses=entry,
        recorded_by=by,
        recorded_at=now,
    )
    audit.record(by, audit.Action.MONEY_REVERSED, entry.reference, reason)
    return _json([undo])[0]


def _json(entries: list[Entry]) -> list[dict[str, Any]]:
    names = identity.full_names([entry.recorded_by for entry in entries])
    undone = set(Entry.objects.filter(reverses__in=entries).values_list("reverses_id", flat=True))
    return [
        {
            "reference": entry.reference,
            "kind": entry.kind,
            "category": entry.category,
            "amount": entry.amount,
            "method": entry.method,
            "note": entry.note,
            "happenedOn": entry.happened_on.isoformat(),
            "reverses": entry.reverses.reference if entry.reverses else None,
            "reversed": entry.pk in undone,
            "by": names.get(entry.recorded_by),
        }
        for entry in entries
    ]


def _months_back(month: date, count: int) -> date:
    index = month.year * 12 + month.month - 1 - count
    return date(index // 12, index % 12 + 1, 1)


def _totals(first: date, end: date) -> dict[tuple[date, str, str], int]:
    """Taka per (month, kind, category) from `first` up to `end`, reversals taken away."""
    totals: defaultdict[tuple[date, str, str], int] = defaultdict(int)
    rows = (
        Entry.objects.filter(happened_on__gte=first, happened_on__lt=end)
        .order_by()
        .annotate(month=TruncMonth("happened_on"), undo=Q(reverses__isnull=False))
        .values("month", "kind", "category", "undo")
        .annotate(sum=Sum("amount"))
    )
    for row in rows:
        sign = -1 if row["undo"] else 1
        totals[row["month"], row["kind"], row["category"]] += sign * row["sum"]
    return totals


def book(month: date) -> dict[str, Any]:
    """One month: what came in and went out, by category, next to the months before it."""
    end = _months_back(month, -1)
    totals = _totals(_months_back(month, TREND - 1), end)

    def total(of: date, kind: str) -> int:
        return sum(n for (at, k, _), n in totals.items() if at == of and k == kind)

    entries = Entry.objects.filter(happened_on__gte=month, happened_on__lt=end)
    return {
        "month": f"{month:%Y-%m}",
        "income": total(month, Kind.INCOME),
        "expense": total(month, Kind.EXPENSE),
        "categories": [
            {"kind": kind, "category": category, "amount": amount}
            for (at, kind, category), amount in sorted(totals.items(), key=lambda t: -t[1])
            if at == month and amount
        ],
        "months": [
            {
                "month": f"{of:%Y-%m}",
                "income": total(of, Kind.INCOME),
                "expense": total(of, Kind.EXPENSE),
            }
            for of in (_months_back(month, back) for back in reversed(range(TREND)))
        ],
        "entries": _json(list(entries.select_related("reverses"))),
    }


def _plain(text: str) -> str:
    """Spreadsheets run a cell that starts like a formula, so such text gets a leading quote."""
    return f"'{text}" if text[:1] in ("=", "+", "-", "@", "\t", "\r") else text


def as_csv(month: date) -> str:
    out = StringIO()
    # Excel reads Bangla notes correctly only with this mark in front.
    out.write("\ufeff")
    writer = csv.writer(out)
    writer.writerow(["Date", "Reference", "Kind", "Category", "Taka", "Method", "Note", "Reverses"])
    entries = book(month)["entries"]
    for entry in reversed(entries):
        amount = -entry["amount"] if entry["reverses"] else entry["amount"]
        writer.writerow(
            [
                entry["happenedOn"],
                entry["reference"],
                entry["kind"],
                entry["category"],
                amount,
                entry["method"],
                _plain(entry["note"]),
                entry["reverses"] or "",
            ]
        )
    return out.getvalue()
