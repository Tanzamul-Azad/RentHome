"""Reads search filters from the query string. A bad value means "no filter", never an error,
so an old or hand-edited link still opens results (packages/contracts SearchQuery)."""

from collections.abc import Iterable
from datetime import date, timedelta

from django.http import QueryDict
from django.utils import timezone

from modules.geo.services import LANDMARK_SLUGS

from .query import Query

CATEGORIES = ("seat", "room", "mess", "flat")
FEATURES = ("gas_line", "ips", "lift", "meals", "wifi")
PAGE_SIZE = 24
MAX_PAGE_SIZE = 100
# "1": places only for them. "open": every place they can take.
_AUDIENCE = ("1", "open")


def _positive_int(value: str | None) -> int | None:
    if not value or len(value) > 9 or not value.isdecimal():
        return None
    number = int(value)
    return number if number > 0 else None


def _listed(value: str | None, allowed: Iterable[str]) -> tuple[str, ...]:
    """The allowed values in a comma-separated list, each once and in one order."""
    wanted = set((value or "").split(","))
    return tuple(sorted(wanted.intersection(allowed)))


def free_by(value: str | None, today: date) -> date | None:
    """A day, or the last day that suits someone moving "now" (today) or "next-month"."""
    if value == "now":
        return today
    if value == "next-month":
        after_next = (today.replace(day=1) + timedelta(days=63)).replace(day=1)
        return after_next - timedelta(days=1)
    try:
        return date.fromisoformat(value) if value else None
    except ValueError:
        return None


def parse_query(params: QueryDict, areas: set[str]) -> Query:
    near = params.get("near")
    women, men = params.get("women") in _AUDIENCE, params.get("men") in _AUDIENCE
    return Query(
        categories=_listed(params.get("type"), CATEGORIES),
        areas=_listed(params.get("area"), areas),
        near=near if near in LANDMARK_SLUGS else None,
        max_monthly=_positive_int(params.get("max")),
        # As on the web: women wins when both are set.
        gender="female" if women else "male" if men else None,
        gender_only=params.get("women" if women else "men") != "open",
        available_by=free_by(params.get("by"), timezone.localdate()),
        features=_listed(params.get("has"), FEATURES),
        sort="price" if params.get("sort") == "price" else "fresh",
        include_unknown=params.get("unknown") == "1",
    )


def read_query(params: str, areas: set[str]) -> Query:
    """The search in a stored or shared address ("type=seat&max=7000")."""
    return parse_query(QueryDict(params), areas)


def known_params(params: dict[str, str], areas: set[str]) -> dict[str, str]:
    """The filters search understands, without values it does not know."""
    lists = {"type": CATEGORIES, "area": areas, "has": FEATURES}
    known = {key: ",".join(_listed(params.get(key), allowed)) for key, allowed in lists.items()}
    if params.get("near") in LANDMARK_SLUGS:
        known["near"] = params["near"]
    if (most := _positive_int(params.get("max"))) is not None:
        known["max"] = str(most)
    for who in ("women", "men"):
        if params.get(who) in _AUDIENCE:
            known[who] = params[who]
    if free_by(params.get("by"), timezone.localdate()):
        known["by"] = params["by"]
    if params.get("unknown") == "1":
        known["unknown"] = "1"
    if params.get("sort") == "price":
        known["sort"] = "price"
    return {key: value for key, value in known.items() if value}


def parse_page(params: QueryDict) -> tuple[int, int]:
    offset = _positive_int(params.get("offset")) or 0
    limit = min(_positive_int(params.get("limit")) or PAGE_SIZE, MAX_PAGE_SIZE)
    return offset, limit
