import secrets

from django.contrib.postgres.fields import ArrayField
from django.contrib.postgres.indexes import GinIndex
from django.db import models
from django.utils import timezone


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
    # Minutes to each landmark ({"ewu": 15}), for "within 30 minutes of".
    travel = models.JSONField(default=dict)
    # The card exactly as the API serves it (packages/contracts ListingCard).
    card = models.JSONField()
    # The rest of the public detail (packages/contracts ListingDetail minus the card fields).
    detail = models.JSONField(default=dict)
    # The account that listed it, so a changed first name refreshes its places.
    lister = models.SlugField(max_length=24, blank=True, db_index=True)
    # When the place last came into search.
    consent_until = models.DateTimeField(null=True)
    listed_at = models.DateTimeField(default=timezone.now, db_index=True)

    class Meta:
        db_table = "discoverable_units"
        indexes = [
            models.Index(fields=["category", "area", "monthly_total"], name="du_filter_idx"),
            models.Index(fields=["-confirmed_at"], name="du_fresh_idx"),
            GinIndex(fields=["features"], name="du_features_idx"),
        ]

    def __str__(self) -> str:
        return self.public_id


class SavedPlace(models.Model):
    """A place a renter saved. Kept when the place leaves search, so the list can say so."""

    account = models.SlugField(max_length=24)
    listing = models.SlugField(max_length=24)
    saved_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-saved_at", "-id"]
        constraints = [
            models.UniqueConstraint(fields=["account", "listing"], name="saved_once"),
        ]

    def __str__(self) -> str:
        return f"{self.account} saved {self.listing}"


def new_alert_id() -> str:
    return f"a-{secrets.token_hex(5)}"


class Alert(models.Model):
    """Tells someone when a place that suits their search becomes vacant, by SMS or email and on
    the site, at once or once a day."""

    public_id = models.SlugField(unique=True, max_length=24, default=new_alert_id)
    account = models.SlugField(max_length=24, db_index=True)
    # The search as URL parameters, exactly as the results page shows it.
    query = models.CharField(max_length=500)
    sms = models.BooleanField()
    email = models.BooleanField()
    frequency = models.CharField(max_length=8, choices=[("instant", "Instant"), ("daily", "Daily")])
    created_at = models.DateTimeField(auto_now_add=True)
    checked_at = models.DateTimeField()
    # Legacy arrays are read only once on upgrade. New matches use the indexed relation.
    known = ArrayField(models.CharField(max_length=24), null=True, blank=True)
    initialized = models.BooleanField(default=False)
    # Told about, and not looked at on the site yet.
    unseen = ArrayField(models.CharField(max_length=24), default=list, blank=True)
    last_sent_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["created_at", "id"]
        constraints = [
            models.UniqueConstraint(fields=["account", "query"], name="one_alert_per_search"),
        ]

    def __str__(self) -> str:
        return self.public_id


class AlertMatch(models.Model):
    """One current match. Removed when the home leaves the market."""

    alert = models.ForeignKey(Alert, on_delete=models.CASCADE, related_name="matches")
    listing = models.SlugField(max_length=24, db_index=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["alert", "listing"], name="distinct_current_match")
        ]

    def __str__(self) -> str:
        return f"{self.alert_id} {self.listing}"
