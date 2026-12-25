from django.db import models


class CheckKind(models.TextChoices):
    OWNER_PERMISSION = "owner_permission"
    SITE_VISIT = "site_visit"
    PHOTOS_ON_SITE = "photos_on_site"
    PHONE = "phone"


class Check(models.Model):
    """A passed check on a listing, shown publicly as an evidence chip with its name and date."""

    # The listing's public id; inventory is reached through its services, never a foreign key.
    listing = models.SlugField(max_length=24, db_index=True)
    kind = models.CharField(max_length=20, choices=CheckKind.choices)
    checked_at = models.DateTimeField()

    class Meta:
        ordering = ["listing", "checked_at"]
        constraints = [
            models.UniqueConstraint(fields=["listing", "kind"], name="one_check_per_kind"),
        ]

    def __str__(self) -> str:
        return f"{self.listing} {self.kind}"
