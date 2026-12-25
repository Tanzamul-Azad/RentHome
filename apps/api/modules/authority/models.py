import uuid

from django.db import models


class Grant(models.Model):
    """One representative and one submitted place. Never transferable across submissions."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    listing = models.SlugField(max_length=24, db_index=True)
    agent = models.SlugField(max_length=24, db_index=True)
    recipient = models.CharField(max_length=64, db_index=True)
    owner = models.SlugField(max_length=24, blank=True)
    block = models.SlugField(max_length=100)
    rent = models.PositiveIntegerField()
    floor = models.PositiveSmallIntegerField()
    requested_at = models.DateTimeField()
    accepted_at = models.DateTimeField(null=True)
    expires_at = models.DateTimeField(db_index=True)
    closed_at = models.DateTimeField(null=True)
    version = models.PositiveIntegerField(default=1)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=["listing"],
                condition=models.Q(closed_at__isnull=True),
                name="one_open_grant",
            )
        ]

    def __str__(self) -> str:
        return f"{self.listing} · {self.agent}"
