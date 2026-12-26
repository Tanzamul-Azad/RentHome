"""Loads the synthetic sample world, with every time shifted to today, through each module's
services (no module's models are touched here):
- seed/sample-listings.json: vacant seats, rooms, mess and flats across Dhaka;
- seed/sample-accounts.json: renters with their sign-up answers, saved places and alerts, the
  owners, managers and tenants who list the places, staff (development only), reports and stories.
Every person is synthetic: common Bangladeshi names and example.com addresses."""

import json
from datetime import datetime
from pathlib import Path
from typing import Any

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from modules.discovery import renter
from modules.identity import services as identity
from modules.identity.services import SamplePerson
from modules.inventory import services as inventory
from modules.reputation import services as reputation
from modules.trust import services as trust

SEED = Path(settings.BASE_DIR) / "seed"


class Command(BaseCommand):
    help = "Load the synthetic sample listings, people and reports (development and demos)."

    def add_arguments(self, parser: Any) -> None:
        parser.add_argument(
            "--allow-production",
            action="store_true",
            help="Run even with DEBUG off (a preview server). Nobody can then sign in as a "
            "sample person, and staff accounts are skipped.",
        )

    def handle(self, *args: Any, **options: Any) -> None:
        if settings.SITE_STAGE == "live":
            raise CommandError("Sample accounts and listings cannot be installed on a live site.")
        if not settings.DEBUG and not options["allow_production"]:
            raise CommandError("Sample data is for development. Pass --allow-production to insist.")
        listings = json.loads((SEED / "sample-listings.json").read_text(encoding="utf-8"))
        people = json.loads((SEED / "sample-accounts.json").read_text(encoding="utf-8"))
        # The sample password is public (it is in the repository), so it works in development only.
        people["password"] = people["password"] if settings.DEBUG else None
        now = timezone.now()
        shift = now - datetime.fromisoformat(listings["generatedAt"])

        def moment(value: str) -> datetime:
            return datetime.fromisoformat(value) + shift

        with transaction.atomic():
            listers = self._listers(listings["listings"], people, now)
            for item in listings["listings"]:
                key = f"{item['lister']['firstName']['en']}/{item['lister']['kind']}"
                inventory.load_sample(item, listers[key], shift, moment)
            for person in people["renters"]:
                self._renter(person, people["password"], now)
            staff = people["staff"] if settings.DEBUG else []
            for person in staff:
                identity.ensure_sample_account(
                    SamplePerson(
                        public_id=person["id"],
                        first_name=person["firstName"],
                        first_name_bn=person["firstNameBn"],
                        last_name=person["lastName"],
                        email=person["email"],
                        gender=person["gender"],
                        intent="find",
                        language="en",
                        occupation="job",
                        institution="Find Space",
                        password=people["password"],
                        role=person["role"],
                    ),
                    now,
                )
            for report in people["reports"]:
                trust.load_sample(report, now)
            for story in people["stories"]:
                reputation.load_sample(story, now)
        self.stdout.write(
            self.style.SUCCESS(
                f"Loaded {len(listings['listings'])} listings, {len(listers)} listers, "
                f"{len(people['renters'])} renters, {len(staff)} staff, "
                f"{len(people['reports'])} reports and {len(people['stories'])} stories."
            )
        )

    def _listers(
        self, items: list[dict[str, Any]], people: dict[str, Any], now: datetime
    ) -> dict[str, str]:
        """One account per person listing places; a person may list several."""
        made: dict[str, str] = {}
        for item in items:
            lister = item["lister"]
            key = f"{lister['firstName']['en']}/{lister['kind']}"
            if key in made:
                continue
            profile = people["listers"][key]
            made[key] = identity.ensure_sample_account(
                SamplePerson(
                    public_id=profile["id"],
                    first_name=lister["firstName"]["en"],
                    first_name_bn=lister["firstName"]["bn"],
                    last_name=profile["lastName"],
                    email=profile["email"],
                    gender=profile["gender"],
                    intent=profile["intent"],
                    language=profile["language"],
                    occupation="job" if lister["kind"] == "manager" else "other",
                    password=people["password"],
                    replies_within_hours=lister["repliesWithinHours"],
                ),
                now,
            )
        return made

    def _renter(self, person: dict[str, Any], password: str | None, now: datetime) -> None:
        public_id = identity.ensure_sample_account(
            SamplePerson(
                public_id=person["id"],
                first_name=person["firstName"],
                first_name_bn=person["firstNameBn"],
                last_name=person["lastName"],
                email=person["email"],
                gender=person["gender"],
                intent="find",
                language=person["language"],
                occupation=person["occupation"],
                institution=person["institution"],
                phone=person["phone"],
                password=password,
            ),
            now,
        )
        identity.ensure_sample_preferences(public_id, person["preferences"])
        for listing in reversed(person["saved"]):
            renter.save(public_id, listing)
        # Production previews must never schedule messages to synthetic recipients.
        if not settings.DEBUG and password is None and not settings.ALLOW_CONSOLE_SMS:
            return
        for alert in person["alerts"]:
            renter.set_alert(
                public_id, alert["query"], alert["sms"], alert["email"], alert["frequency"], now
            )
