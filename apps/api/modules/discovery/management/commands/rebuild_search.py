"""Rewrite every row search reads. Run after each deploy: a release may add public facts that rows
written by the previous one do not have."""

from typing import Any

from django.core.management.base import BaseCommand

from modules.discovery import services


class Command(BaseCommand):
    help = "Rebuild the public search projection from the listings."

    def handle(self, *args: Any, **options: Any) -> None:
        self.stdout.write(self.style.SUCCESS(f"{services.rebuild()} places in search."))
