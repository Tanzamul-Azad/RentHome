"""Give an account that already signs in full staff rights. The person signs in on the site first
(Google, or a code by email), so there is no separate admin password to look after."""

from typing import Any

from django.core.management.base import BaseCommand, CommandError, CommandParser

from modules.identity import staff
from modules.identity.models import Account
from modules.identity.roles import ADMIN, NO_ROLE


class Command(BaseCommand):
    help = "Make the account with this email an admin, or --remove its staff rights."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("email")
        parser.add_argument("--remove", action="store_true")

    def handle(self, *args: Any, **options: Any) -> None:
        account = Account.objects.filter(
            user__email__iexact=options["email"].strip(), user__is_active=True
        ).first()
        if account is None:
            raise CommandError("No active account has this email. Sign in on the site first.")
        staff.give_role(account, NO_ROLE if options["remove"] else ADMIN, by="")
        self.stdout.write(self.style.SUCCESS("Done."))
