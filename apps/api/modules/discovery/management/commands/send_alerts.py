from typing import Any

from django.core.management.base import BaseCommand
from django.utils import timezone

from modules.discovery import renter


class Command(BaseCommand):
    help = "Send new-match alerts that are due. Run every 10 minutes (instant alerts) or more."

    def handle(self, *args: Any, **options: Any) -> None:
        sent = renter.send_due(timezone.now())
        self.stdout.write(f"Sent {sent} alert messages.")
