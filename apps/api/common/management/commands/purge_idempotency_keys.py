from typing import Any

from django.core.management.base import BaseCommand

from common import idempotency


class Command(BaseCommand):
    help = "Delete stored Idempotency-Key answers older than 24 hours. Run daily."

    def handle(self, *args: Any, **options: Any) -> None:
        removed = idempotency.purge()
        self.stdout.write(f"Removed {removed} old idempotency records.")
