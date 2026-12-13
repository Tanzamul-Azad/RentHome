"""Loads the synthetic sample listings (seed/sample-listings.json, exported from packages/contracts
fixtures by apps/web/src/features/search/api-seed.test.ts), with every time shifted to today."""

import json
from argparse import ArgumentParser
from datetime import date, datetime
from pathlib import Path
from typing import Any

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from modules.inventory import services
from modules.inventory.models import Availability, Listing, Photo, Review
from modules.verification import services as verification

SEED_FILE = Path(settings.BASE_DIR) / "seed" / "sample-listings.json"


class Command(BaseCommand):
    help = "Load the synthetic sample listings (development and review environments only)."

    def add_arguments(self, parser: ArgumentParser) -> None:
        parser.add_argument(
            "--allow-production",
            action="store_true",
            help="Run even with DEBUG off. Only for a staging or demo environment.",
        )

    def handle(self, *args: Any, **options: Any) -> None:
        if not settings.DEBUG and not options["allow_production"]:
            raise CommandError("Sample data is for development. Pass --allow-production to insist.")
        data = json.loads(SEED_FILE.read_text(encoding="utf-8"))
        shift = timezone.now() - datetime.fromisoformat(data["generatedAt"])

        def moment(value: str) -> datetime:
            return datetime.fromisoformat(value) + shift

        with transaction.atomic():
            for item in data["listings"]:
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
                        "commute_minutes": item["commute"]["minutes"],
                        "commute_to": item["commute"]["to"],
                        "features": item["features"],
                        "available_from": date.fromisoformat(item["availableFrom"]) + shift,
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
                verification.replace_checks(
                    listing.public_id,
                    [(check["kind"], moment(check["at"])) for check in item["checks"]],
                )
                services.listing_changed(listing.public_id)
        self.stdout.write(self.style.SUCCESS(f"Loaded {len(data['listings'])} sample listings."))
