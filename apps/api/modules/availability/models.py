from django.db import models


class Reminder(models.Model):
    """A "still vacant?" message sent to a lister. One per stage of each confirmation, so running
    the job twice never sends twice."""

    listing = models.SlugField(max_length=24)
    # The confirmation that is growing old; a new one starts the stages again.
    confirmed_at = models.DateTimeField()
    stage = models.PositiveSmallIntegerField()
    sent_at = models.DateTimeField()

    class Meta:
        ordering = ["-sent_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["listing", "confirmed_at", "stage"], name="one_reminder_per_stage"
            ),
        ]

    def __str__(self) -> str:
        return f"{self.listing} stage {self.stage}"
