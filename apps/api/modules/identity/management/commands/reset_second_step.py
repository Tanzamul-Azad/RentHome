"""For a member of staff who lost their phone: the next time they open the console, they set up an
authenticator app again. Make sure it is really them before running it."""

from typing import Any

from django.core.management.base import BaseCommand, CommandError, CommandParser

from modules.identity import second_step
from modules.identity.models import Account


class Command(BaseCommand):
    help = "Forget the authenticator app of the staff account with this email."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument("email")

    def handle(self, *args: Any, **options: Any) -> None:
        account = Account.objects.filter(user__email__iexact=options["email"].strip()).first()
        if account is None or not second_step.reset(account):
            raise CommandError("No account with this email has set the second step up.")
        self.stdout.write(self.style.SUCCESS("Done."))
