from django.contrib.postgres.fields import ArrayField
from django.contrib.postgres.indexes import GinIndex
from django.db import models


class DiscoverableUnit(models.Model):
    """The public projection search reads (`discoverable_units`).

    Only allowlisted fields, and only places that are listed.

    Rows are written by `services.refresh` in the same transaction as the change they reflect.
    Search never reads the private inventory tables.
    """

    public_id = models.SlugField(primary_key=True, max_length=24)
    category = models.CharField(max_length=8)
    area = models.SlugField(max_length=40)
    block = models.SlugField(max_length=40)
    gender = models.CharField(max_length=8)
    monthly_total = models.PositiveIntegerField()
    # A monthly part is unknown, so monthly_total is a lower bound.
    monthly_is_partial = models.BooleanField()
    available_from = models.DateField()
    features = ArrayField(models.CharField(max_length=16), default=list)
    confirmed_at = models.DateTimeField()
    # The card exactly as the API serves it (packages/contracts ListingCard).
    card = models.JSONField()

    class Meta:
        db_table = "discoverable_units"
        indexes = [
            models.Index(fields=["category", "area", "monthly_total"], name="du_filter_idx"),
            models.Index(fields=["-confirmed_at"], name="du_fresh_idx"),
            GinIndex(fields=["features"], name="du_features_idx"),
        ]

    def __str__(self) -> str:
        return self.public_id
