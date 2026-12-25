"""Counts per calendar day in Dhaka."""

from datetime import date, datetime
from typing import Any

from django.db.models import Count, QuerySet
from django.db.models.functions import TruncDate


def per_day(rows: QuerySet[Any], field: str, since: datetime) -> dict[date, int]:
    """How many rows have `field` on each day from `since`. Days without any are left out."""
    counted = (
        rows.filter(**{f"{field}__gte": since})
        .order_by()
        .annotate(day=TruncDate(field))
        .values("day")
        .annotate(n=Count("pk"))
    )
    return {row["day"]: row["n"] for row in counted}
