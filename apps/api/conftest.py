import json
from collections.abc import Callable
from datetime import timedelta
from typing import Any

import pytest
from django.utils import timezone

from modules.identity import services as identity
from modules.inventory import services as inventory
from modules.inventory.models import Availability, Commute, Listing, Photo, Review

MakeListing = Callable[..., Listing]


def person(public_id: str, first_name: str, **fields: Any) -> str:
    """A synthetic account with a finished profile; override any SamplePerson field."""
    values: dict[str, Any] = {
        "public_id": public_id,
        "first_name": first_name,
        "first_name_bn": "",
        "last_name": "Test",
        "email": "",
        "gender": "unsaid",
        "intent": "find",
    }
    values.update(fields)
    return identity.ensure_sample_account(identity.SamplePerson(**values), timezone.now())


@pytest.fixture
def make_listing(db: None) -> MakeListing:
    """A listed (approved, available, confirmed, photographed) place; override any field."""
    # Transaction tests flush migration data between cases.
    from importlib import import_module

    from django.apps import apps

    from modules.geo.models import Area

    if not Area.objects.exists():
        for migration in ("0002_pilot_areas", "0003_all_dhaka"):
            import_module("modules.geo.migrations." + migration).add(apps, None)
    counter = iter(range(1000, 9999))

    lister = person("u-test-lister", "Rina", intent="list")

    def make(photos: int = 1, commute: tuple[str, int] = ("ewu", 10), **fields: Any) -> Listing:
        values: dict[str, Any] = {
            "public_id": f"t-{next(counter)}",
            "category": "seat",
            "block": "east-rampura",
            "gender": "any",
            "rent": 5000,
            "service_charge": 500,
            "utilities_estimate": 500,
            "advance_months": 1,
            "lister": "",
            "features": [],
            "available_from": timezone.localdate(),
            "floor": 2,
            "floors": 6,
            "bathroom": "shared",
            "review": Review.APPROVED,
            "declared_at": timezone.now(),
            "availability": Availability.AVAILABLE,
            "confirmed_at": timezone.now() - timedelta(hours=1),
        }
        values["lister"] = lister
        values.update(fields)
        listing = Listing.objects.create(**values)
        Commute.objects.create(listing=listing, to=commute[0], minutes=commute[1], mode="walk")
        for position in range(photos):
            Photo.objects.create(
                listing=listing,
                url=f"https://img.test/{listing.public_id}/{position}.jpg",
                kind="room",
                position=position,
            )
        if listing.review == Review.APPROVED:
            from modules.verification import services as verification

            verification.replace_checks(
                listing.public_id,
                [
                    (kind, timezone.now())
                    for kind in ("owner_permission", "site_visit", "photos_on_site")
                ],
            )
        else:
            inventory.listing_changed(listing.public_id)
        return listing

    return make


class Api:
    """A browser-like client: keeps cookies, sends the CSRF token and an Idempotency-Key."""

    def __init__(self) -> None:
        from django.test import Client

        self.client = Client(enforce_csrf_checks=True)
        self.client.get("/v1/auth/session")
        self._keys = iter(range(10_000_000))

    def call(self, method: str, path: str, body: Any = None, key: str | None = None) -> Any:
        token = self.client.cookies["csrftoken"].value
        return self.client.generic(
            method,
            path,
            data=json.dumps(body) if body is not None else "",
            content_type="application/json",
            headers={
                "X-CSRFToken": token,
                "Idempotency-Key": key or f"key-{next(self._keys):08d}",
            },
        )

    def get(self, path: str) -> Any:
        return self.client.get(path)

    def sign_in(self, phone: str = "01812345678") -> dict[str, Any]:
        sent = self.call("POST", "/v1/auth/otp/request", {"channel": "sms", "to": phone})
        assert sent.status_code == 200
        response = self.call(
            "POST", "/v1/auth/otp/verify", {"channel": "sms", "to": phone, "code": "123456"}
        )
        assert response.status_code == 200
        data: dict[str, Any] = response.json()
        return data


@pytest.fixture
def api(db: None, settings: Any) -> Api:
    settings.AUTH_TEST_CODE = "123456"
    return Api()


def staff(api: Api, role: str) -> str:
    """Signs `api` in as a member of staff with this role (roles.py), or "admin"."""
    email = f"{role.lower()}@example.com"
    account = person(f"u-{role.lower()}", role.capitalize(), email=email, role=role)
    to = {"channel": "email", "to": email}
    assert api.call("POST", "/v1/auth/otp/request", to).status_code == 200
    assert api.call("POST", "/v1/auth/otp/verify", {**to, "code": "123456"}).status_code == 200
    return account
