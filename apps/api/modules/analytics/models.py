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


class PilotSample(models.Model):
    """One reconciled field sample. Store aggregate counts only."""

    week_ending = models.DateField(unique=True)
    rechecked = models.PositiveIntegerField()
    stale = models.PositiveIntegerField()
    replies_reviewed = models.PositiveIntegerField()
    relevant = models.PositiveIntegerField()
    active_units = models.PositiveIntegerField()
    field_cost_taka = models.PositiveIntegerField()
    upheld_scams = models.PositiveIntegerField()
    joined = models.PositiveIntegerField()
    returned_week_two = models.PositiveIntegerField()

    class Meta:
        ordering = ["-week_ending"]
        constraints = [
            models.CheckConstraint(
                condition=models.Q(stale__lte=models.F("rechecked")), name="stale_sample_size"
            ),
            models.CheckConstraint(
                condition=models.Q(relevant__lte=models.F("replies_reviewed")),
                name="reply_sample_size",
            ),
            models.CheckConstraint(
                condition=models.Q(returned_week_two__lte=models.F("joined")),
                name="return_sample_size",
            ),
        ]

    def __str__(self) -> str:
        return self.week_ending.isoformat()
