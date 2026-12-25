from django.db import models


class SearchDay(models.Model):
    """How many filtered searches a day found enough to choose from. Counts only: nothing about
    who searched or what for."""

    day = models.DateField(unique=True)
    searches = models.PositiveIntegerField(default=0)
    # Searches that found at least CHOICE places.
    with_choice = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["-day"]

    def __str__(self) -> str:
        return f"{self.day}: {self.with_choice}/{self.searches}"
