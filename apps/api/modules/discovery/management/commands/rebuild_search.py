from typing import Any

from django.core.management.base import BaseCommand
from django.db import transaction

from modules.discovery import services


class Command(BaseCommand):
    help = "Rewrite the search projection from inventory. Run after a deploy that changes it."

    def handle(self, *args: Any, **options: Any) -> None:
        with transaction.atomic():
            listed = services.rebuild()
        self.stdout.write(self.style.SUCCESS(f"{listed} places are listed."))
