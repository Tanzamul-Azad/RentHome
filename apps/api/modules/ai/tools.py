"""What the model may do: read our own public data and point at our own pages. Nothing here changes
anything; an alert is only offered, and the person turns it on."""

from dataclasses import asdict
from datetime import datetime
from typing import Any

from modules.discovery import services as discovery
from modules.geo import services as geo

from .reply import PAGES, Reply
from .rules import search


def _text(description: str, **more: Any) -> dict[str, Any]:
    return {"type": "string", "description": description, **more}


def _list(description: str, values: list[str]) -> dict[str, Any]:
    return {
        "type": "array",
        "description": description,
        "items": {"type": "string", "enum": values},
    }


def declarations(areas: list[str]) -> list[dict[str, Any]]:
    kinds = list(discovery.CATEGORIES)
    return [
        {
            "name": "search_homes",
            "description": "Search the homes vacant now. Give only what the person asked for, and "
            "keep what they asked for earlier. Returns how many match and the first few.",
            "parameters": {
                "type": "object",
                "properties": {
                    "types": _list("Kinds of place, any of them.", kinds),
                    "areas": _list("Areas, any of them.", areas),
                    "near": _text(
                        "Within 30 minutes of this landmark.", enum=list(geo.LANDMARK_SLUGS)
                    ),
                    "max_monthly_total": {
                        "type": "integer",
                        "description": "Highest full monthly cost in taka, bills included.",
                    },
                    "for_whom": _text("Kept only for women or men.", enum=["women", "men"]),
                    "free_by": _text("Vacant by this day, YYYY-MM-DD."),
                    "must_have": _list("Things the home must have.", list(discovery.FEATURES)),
                    "cheapest_first": {"type": "boolean"},
                },
            },
        },
        {
            "name": "look_at_home",
            "description": "Everything public about one home, by its id.",
            "parameters": {
                "type": "object",
                "properties": {"id": _text("The home's id.")},
                "required": ["id"],
            },
        },
        {
            "name": "usual_cost",
            "description": "What this kind of place costs a month now: the middle half of the full "
            "totals listed today.",
            "parameters": {
                "type": "object",
                "properties": {
                    "type": _text("Kind of place.", enum=kinds),
                    "area": _text("Area; leave out for all of Dhaka.", enum=areas),
                },
                "required": ["type"],
            },
        },
        {
            "name": "point_to_page",
            "description": "Put a button to a page of the site under the answer. Set open_now only "
            "when the person asked to be taken there.",
            "parameters": {
                "type": "object",
                "properties": {
                    "page": _text("The page.", enum=list(PAGES)),
                    "open_now": {"type": "boolean"},
                },
                "required": ["page"],
            },
        },
        {
            "name": "offer_alert",
            "description": "Show the button that alerts the person when a home like the last "
            "search becomes vacant. Search first.",
            "parameters": {"type": "object", "properties": {}},
        },
    ]


def _brief(card: dict[str, Any]) -> dict[str, Any]:
    """A home as the model reads it: no photo addresses, and the total worked out."""
    parts = (card["rent"], card["serviceCharge"], card["utilitiesEstimate"])
    return {
        "id": card["id"],
        "type": card["category"],
        "block": card["block"],
        "for": card["gender"],
        "rent": card["rent"],
        "service_charge": card["serviceCharge"],
        "utilities": card["utilitiesEstimate"],
        "monthly_total": sum(part or 0 for part in parts),
        "total_is_lower_bound": None in parts,
        "advance_months": card["advanceMonths"],
        "features": card["features"],
        "minutes_to": {card["commute"]["to"]: card["commute"]["minutes"]},
        "confirmed_at": card["confirmedAt"],
        "available_from": card["availableFrom"],
        "travel": card["commute"],
        "checks": [check["kind"] for check in card["checks"]],
    }


_DETAILS = (
    "floor", "floors", "bathroom", "roomShare", "sizeSqft", "availableFrom", "minStayMonths",
    "gateClosesAt", "rules", "suits", "amenities",
)  # fmt: skip


def _strings(value: Any) -> list[str]:
    return [one for one in value if isinstance(one, str)] if isinstance(value, list) else []


class Desk:
    """Carries out the model's calls and gathers what the answer will show."""

    def __init__(self, now: datetime) -> None:
        self.now = now
        self.reply = Reply()

    def run(self, name: str, args: dict[str, Any]) -> dict[str, Any]:
        work = {
            "search_homes": self._search,
            "look_at_home": self._look,
            "usual_cost": self._cost,
            "point_to_page": self._page,
            "offer_alert": self._alert,
        }.get(name)
        return work(args) if work else {"error": "No such tool."}

    def _search(self, args: dict[str, Any]) -> dict[str, Any]:
        params: dict[str, str] = {}
        for key, name in (("type", "types"), ("area", "areas"), ("has", "must_have")):
            if chosen := _strings(args.get(name)):
                params[key] = ",".join(chosen)
        most = args.get("max_monthly_total")
        if isinstance(most, int | float) and most > 0:
            params["max"] = str(int(most))
        if args.get("for_whom") in ("women", "men"):
            params[args["for_whom"]] = "1"
        for key, name in (("near", "near"), ("by", "free_by")):
            if isinstance(args.get(name), str):
                params[key] = args[name]
        if args.get("cheapest_first") is True:
            params["sort"] = "price"
        # Values the search does not know are dropped, as they are from any address.
        found = search(discovery.known_params(params, geo.area_slugs()), [], self.now)
        assert found.search is not None
        self.reply.search, self.reply.places = found.search, found.places
        self.reply.offer_alert = found.search.total == 0
        return {
            "matching": found.search.total,
            "searched_for": found.search.params,
            "homes": [_brief(card) for card in found.places],
        }

    def _look(self, args: dict[str, Any]) -> dict[str, Any]:
        found = discovery.detail(str(args.get("id", "")), self.now)
        if found is None:
            return {"error": "This home is no longer shown."}
        card = discovery.card(found["id"], self.now)
        if card and self.reply.search is None and card not in self.reply.places:
            self.reply.places.append(card)
        return {
            **_brief(found),
            **{key: found[key] for key in _DETAILS},
            "minutes_to": {trip["to"]: trip["minutes"] for trip in found["commutes"]},
        }

    def _cost(self, args: dict[str, Any]) -> dict[str, Any]:
        kind, area = args.get("type"), args.get("area")
        if kind not in discovery.CATEGORIES:
            return {"error": "Unknown kind of place."}
        guide = discovery.rent_guide(kind, area if area in geo.area_slugs() else None, self.now)
        if guide is None:
            return {"error": "Too few homes are listed to say."}
        self.reply.guide = {"type": kind, **asdict(guide)}
        return asdict(guide)

    def _page(self, args: dict[str, Any]) -> dict[str, Any]:
        page = args.get("page")
        if page not in PAGES:
            return {"error": "No such page."}
        if args.get("open_now") is True:
            self.reply.go = page
        elif page not in self.reply.pages:
            self.reply.pages.append(page)
        return {"done": True}

    def _alert(self, args: dict[str, Any]) -> dict[str, Any]:
        if self.reply.search is None:
            return {"error": "Search first."}
        self.reply.offer_alert = True
        return {"done": True}
