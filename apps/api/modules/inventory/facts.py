"""What other modules may know about listings: public facts and small look-ups."""

from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
from typing import Any

from django.conf import settings
from django.db.models import QuerySet

from common import events
from modules.authority import services as authority
from modules.commerce import services as commerce
from modules.geo import services as geo
from modules.verification import services as verification

from .models import (
    OPTION_RULES,
    SUITS,
    Availability,
    Commute,
    HouseRule,
    ListerKind,
    ListerOption,
    Listing,
    Photo,
    Review,
)


@dataclass(frozen=True)
class PhotoFacts:
    url: str
    kind: str


@dataclass(frozen=True)
class CommuteFacts:
    to: str
    minutes: int
    mode: str
    source: str = "measured"


@dataclass(frozen=True)
class PublicFacts:
    """Everything about a listing that may be public. No address, location or contact."""

    public_id: str
    category: str
    block: str
    gender: str
    rent: int
    service_charge: int | None
    utilities_estimate: int | None
    advance_months: int | None
    features: tuple[str, ...]
    photos: tuple[PhotoFacts, ...]
    commutes: tuple[CommuteFacts, ...]
    available_from: date
    confirmed_at: datetime | None
    lister: str
    lister_kind: str
    floor: int
    floors: int
    bathroom: str | None
    room_share: int | None
    size_sqft: int | None
    min_stay_months: int | None
    gate_closes_at: time | None
    rules: tuple[str, ...]
    suits: tuple[str, ...]
    amenities: tuple[str, ...]
    # Whether the lister lets renters ask for their number. The number itself is never a fact.
    calls: bool
    whatsapp: bool
    # Approved, available, confirmed at least once, with a photo, a commute and a lister.
    # Freshness is checked when searching, since it changes with time alone.
    listed: bool
    consent_until: datetime | None = None


def evidence_complete(listing: Listing) -> bool:
    """Only explicit declarations or a current mandate can pass review."""
    if listing.public_id.startswith("s-"):
        return settings.SITE_STAGE == "preview" and listing.review == Review.APPROVED
    if not listing.declared_at:
        return False
    if listing.lister_kind == ListerKind.MANAGER:
        if not authority.valid_until(listing.public_id, listing.lister):
            return False
    elif listing.lister_kind != ListerKind.OWNER:
        return False
    checks = {kind for kind, _ in verification.checks_for(listing.public_id)}
    return {"owner_permission", "site_visit", "photos_on_site"} <= checks


def public_facts(public_id: str) -> PublicFacts | None:
    listing = (
        Listing.objects.filter(public_id=public_id).prefetch_related("photos", "commutes").first()
    )
    # An unfinished draft has no public facts.
    if (
        listing is None
        or listing.rent is None
        or listing.available_from is None
        or listing.floor is None
        or listing.floors is None
        or not (listing.category and listing.block and listing.gender)
    ):
        return None
    photos = tuple(PhotoFacts(url=p.url, kind=p.kind) for p in listing.photos.all())
    commutes = _commutes(listing)
    chosen = set(listing.options)
    rules = {*listing.rules, *(rule for option, rule in OPTION_RULES.items() if option in chosen)}
    return PublicFacts(
        public_id=listing.public_id,
        category=listing.category,
        block=listing.block,
        gender=listing.gender,
        rent=listing.rent,
        service_charge=listing.service_charge,
        utilities_estimate=listing.utilities_estimate,
        advance_months=listing.advance_months,
        features=tuple(listing.features),
        photos=photos,
        commutes=commutes,
        available_from=listing.available_from,
        confirmed_at=listing.confirmed_at,
        lister=listing.lister,
        lister_kind=listing.lister_kind,
        floor=listing.floor,
        floors=listing.floors,
        bathroom=listing.bathroom or None,
        room_share=listing.room_share,
        size_sqft=listing.size_sqft,
        min_stay_months=listing.min_stay_months,
        gate_closes_at=listing.gate_closes_at,
        rules=tuple(rule for rule in HouseRule.values if rule in rules),
        suits=tuple(option for option in SUITS if option in chosen),
        amenities=tuple(
            option
            for option in ListerOption.values
            if option in chosen and option not in SUITS and option not in OPTION_RULES
        ),
        calls=listing.contact_reveal,
        whatsapp=listing.contact_reveal and listing.contact_whatsapp,
        consent_until=authority.valid_until(public_id, listing.lister)
        if listing.lister_kind == ListerKind.MANAGER
        else None,
        listed=(
            listing.review == Review.APPROVED
            and listing.availability == Availability.AVAILABLE
            and listing.confirmed_at is not None
            and bool(photos)
            and bool(commutes)
            and bool(listing.lister)
            and evidence_complete(listing)
            and commerce.cleared(public_id)
        ),
    )


def _commutes(listing: Listing) -> tuple[CommuteFacts, ...]:
    """Times measured for this listing first, then estimates from its block for the rest."""
    measured = [
        CommuteFacts(to=c.to, minutes=c.minutes, mode=c.mode) for c in listing.commutes.all()
    ]
    known = {commute.to for commute in measured}
    return (
        *measured,
        *(
            CommuteFacts(to=travel.to, minutes=travel.minutes, mode=travel.mode, source="estimate")
            for travel in geo.travel_from(listing.block)
            if travel.to not in known
        ),
    )


def exists(public_id: str) -> bool:
    return Listing.objects.filter(public_id=public_id).exists()


def public_ids() -> list[str]:
    return list(Listing.objects.values_list("public_id", flat=True))


def glimpses(public_ids: list[str]) -> dict[str, dict[str, Any]]:
    """What staff need to recognise places by in a list (contracts PlaceGlimpse), by id."""
    rows = Listing.objects.filter(public_id__in=public_ids).prefetch_related("photos")
    return {
        listing.public_id: {
            "category": listing.category or None,
            "block": listing.block or None,
            "photo": next((photo.url for photo in listing.photos.all()), None),
        }
        for listing in rows
    }


@dataclass(frozen=True)
class ContactChoice:
    """Who listed a place and how they agreed to be reached. For messaging only, never a page."""

    lister: str
    reveal: bool
    whatsapp: bool
    hours: str


def whatsapp_ids(ids: list[str]) -> set[str]:
    return set(
        Listing.objects.filter(
            public_id__in=ids, contact_reveal=True, contact_whatsapp=True
        ).values_list("public_id", flat=True)
    )


def contact_choice(public_id: str) -> ContactChoice | None:
    listing = Listing.objects.filter(public_id=public_id).first()
    if listing is None or not listing.lister:
        return None
    return ContactChoice(
        lister=listing.lister,
        reveal=listing.contact_reveal,
        whatsapp=listing.contact_whatsapp,
        hours=listing.contact_hours,
    )


@dataclass(frozen=True)
class Vacancy:
    """A listed place as its own lister is asked about it ("still vacant?")."""

    public_id: str
    lister: str
    category: str
    block: str
    rent: int | None
    photo_url: str | None
    confirmed_at: datetime | None
    version: int


def _vacancy(listing: Listing) -> Vacancy:
    cover = next(iter(listing.photos.all()), None)
    return Vacancy(
        public_id=listing.public_id,
        lister=listing.lister,
        category=listing.category,
        block=listing.block,
        rent=listing.rent,
        photo_url=cover.url if cover else None,
        confirmed_at=listing.confirmed_at,
        version=listing.version,
    )


def _listed() -> QuerySet[Listing]:
    return Listing.objects.filter(
        review=Review.APPROVED, availability=Availability.AVAILABLE
    ).exclude(lister="")


def vacancy(public_id: str) -> Vacancy | None:
    listing = _listed().filter(public_id=public_id).first()
    return _vacancy(listing) if listing else None


def confirmed_between(oldest: datetime, newest: datetime) -> list[Vacancy]:
    """Listed places last confirmed in that span, oldest confirmation first."""
    rows = (
        _listed()
        .prefetch_related("photos")
        .filter(confirmed_at__gt=oldest, confirmed_at__lte=newest)
    )
    return [_vacancy(listing) for listing in rows.order_by("confirmed_at")]


def ids_listed_by(lister: str) -> list[str]:
    return list(Listing.objects.filter(lister=lister).values_list("public_id", flat=True))


def listing_changed(public_id: str) -> None:
    """Call after any change to a listing or its photos, inside the same transaction."""
    events.publish(events.LISTING_CHANGED, public_id)


def load_sample(
    item: dict[str, Any], lister: str, shift: timedelta, moment: Callable[[str], datetime]
) -> None:
    """Create or replace one sample listing (seed_sample), approved and available.

    `item` is a packages/contracts ListingDetail; its times are moved by `shift` to today.
    """
    gate = item["gateClosesAt"]
    listing, _ = Listing.objects.update_or_create(
        public_id=item["id"],
        defaults={
            "category": item["category"],
            "block": item["block"],
            "gender": item["gender"],
            "rent": item["rent"],
            "service_charge": item["serviceCharge"],
            "utilities_estimate": item["utilitiesEstimate"],
            "advance_months": item["advanceMonths"],
            "features": item["features"],
            "available_from": date.fromisoformat(item["availableFrom"]) + shift,
            "lister": lister,
            "lister_kind": item["lister"]["kind"],
            "floor": item["floor"],
            "floors": item["floors"],
            "bathroom": item["bathroom"],
            "room_share": item["roomShare"],
            "size_sqft": item["sizeSqft"],
            "min_stay_months": item["minStayMonths"],
            "gate_closes_at": time.fromisoformat(gate) if gate else None,
            "rules": item["rules"],
            "review": Review.APPROVED,
            "availability": Availability.AVAILABLE,
            "confirmed_at": moment(item["confirmedAt"]),
        },
    )
    listing.photos.all().delete()
    Photo.objects.bulk_create(
        Photo(listing=listing, url=photo["url"], kind=photo["kind"], position=index)
        for index, photo in enumerate(item["photos"])
    )
    listing.commutes.all().delete()
    Commute.objects.bulk_create(
        Commute(listing=listing, position=index, **commute)
        for index, commute in enumerate(item["commutes"])
    )
    verification.replace_checks(
        listing.public_id, [(check["kind"], moment(check["at"])) for check in item["checks"]]
    )
    listing_changed(listing.public_id)
