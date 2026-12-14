"""Loads the synthetic sample data, with every time shifted to today:
- seed/sample-listings.json, exported from packages/contracts fixtures by
  apps/web/src/features/search/api-seed.test.ts, and a synthetic lister account for each;
- seed/sample-accounts.json, the accounts the browser tests sign in with."""

import json
from argparse import ArgumentParser
from datetime import date, datetime, time
from pathlib import Path
from typing import Any

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from modules.identity import services as identity
from modules.inventory import services
from modules.inventory.models import Availability, Commute, Listing, Photo, Review
from modules.verification import services as verification

SEED = Path(settings.BASE_DIR) / "seed"


class Command(BaseCommand):
    help = "Load the synthetic sample listings and accounts (development and review only)."

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument(
            "--allow-production",
            action="store_true",
            help="Run even with DEBUG off. Only for a staging or demo environment.",
        )

    def handle(self, *args: Any, **options: Any) -> None:
        if not settings.DEBUG and not options["allow_production"]:
            raise CommandError("Sample data is for development. Pass --allow-production to insist.")
        data = json.loads((SEED / "sample-listings.json").read_text(encoding="utf-8"))
        accounts = json.loads((SEED / "sample-accounts.json").read_text(encoding="utf-8"))
        shift = timezone.now() - datetime.fromisoformat(data["generatedAt"])

        def moment(value: str) -> datetime:
            return datetime.fromisoformat(value) + shift

        with transaction.atomic():
            for account in accounts["accounts"]:
                identity.ensure_sample_account(
                    account["id"],
                    first_name=account["firstName"],
                    first_name_bn=account["firstNameBn"],
                    email=account["email"],
                    phone=account["phone"],
                    password=account["password"],
                )
            for item in data["listings"]:
                self._load(item, shift, moment)
        self.stdout.write(
            self.style.SUCCESS(
                f"Loaded {len(data['listings'])} sample listings "
                f"and {len(accounts['accounts'])} sample accounts."
            )
        )

    def _load(self, item: dict[str, Any], shift: Any, moment: Any) -> None:
        lister = item["lister"]
        lister_id = identity.ensure_sample_account(
            f"u-sample-{item['id']}",
            first_name=lister["firstName"]["en"],
            first_name_bn=lister["firstName"]["bn"],
            replies_within_hours=lister["repliesWithinHours"],
        )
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
                "lister": lister_id,
                "lister_kind": lister["kind"],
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
            listing.public_id,
            [(check["kind"], moment(check["at"])) for check in item["checks"]],
        )
        services.listing_changed(listing.public_id)
