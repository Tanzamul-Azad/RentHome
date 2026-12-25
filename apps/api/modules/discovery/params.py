"""Reads search filters from the query string. A bad value means "no filter", never an error,
so an old or hand-edited link still opens results (packages/contracts SearchQuery)."""

from datetime import date

from django.http import QueryDict

from modules.geo.services import LANDMARK_SLUGS

from .services import Query

CATEGORIES = {"seat", "room", "mess", "flat"}
FEATURES = ("gas_line", "ips", "lift", "meals", "wifi")
PAGE_SIZE = 20
MAX_PAGE_SIZE = 100
# "1": places only for them. "open": every place they can take.
_AUDIENCE = ("1", "open")


def _positive_int(value: str | None) -> int | None:
    if value is None or not value.isdigit():
        return None
    number = int(value)
    return number if number > 0 else None


def _date(value: str | None) -> date | None:
    try:
        return date.fromisoformat(value) if value else None
    except ValueError:
        return None


def parse_query(params: QueryDict, areas: set[str]) -> Query:
    category = params.get("type")
    area = params.get("area")
    near = params.get("near")
    women, men = params.get("women") in _AUDIENCE, params.get("men") in _AUDIENCE
    wanted = set((params.get("has") or "").split(","))
    return Query(
        category=category if category in CATEGORIES else None,
        area=area if area in areas else None,
        near=near if near in LANDMARK_SLUGS else None,
        max_monthly=_positive_int(params.get("max")),
        # As on the web: women wins when both are set.
        gender="female" if women else "male" if men else None,
        gender_only=params.get("women" if women else "men") != "open",
        available_by=_date(params.get("by")),
        features=tuple(feature for feature in FEATURES if feature in wanted),
        sort="price" if params.get("sort") == "price" else "fresh",
        include_unknown=params.get("unknown") == "1",
    )


def parse_page(params: QueryDict) -> tuple[int, int]:
    offset = _positive_int(params.get("offset")) or 0
    limit = min(_positive_int(params.get("limit")) or PAGE_SIZE, MAX_PAGE_SIZE)
    return offset, limit
