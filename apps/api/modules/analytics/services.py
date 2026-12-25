"""The analytics module's public interface: anonymous counts other modules report."""

from datetime import date

from django.db.models import F

from .models import SearchDay

# A renter has a real choice from three places up (MASTER_PLAN §2.3).
CHOICE = 3


def record_search(found: int, day: date) -> None:
    row, _ = SearchDay.objects.get_or_create(day=day)
    SearchDay.objects.filter(pk=row.pk).update(
        searches=F("searches") + 1, with_choice=F("with_choice") + int(found >= CHOICE)
    )
