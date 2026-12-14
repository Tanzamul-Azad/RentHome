from django.contrib.gis.db import models
from django.contrib.postgres.fields import ArrayField


class Category(models.TextChoices):
    SEAT = "seat"
    ROOM = "room"
    MESS = "mess"
    FLAT = "flat"


class Gender(models.TextChoices):
    FEMALE = "female"
    MALE = "male"
    ANY = "any"


class Feature(models.TextChoices):
    GAS_LINE = "gas_line"
    IPS = "ips"
    LIFT = "lift"
    MEALS = "meals"
    WIFI = "wifi"


class CommutePlace(models.TextChoices):
    EWU = "ewu", "East West University"
    GULSHAN1 = "gulshan1", "Gulshan 1"
    MOTIJHEEL = "motijheel", "Motijheel"


class TravelMode(models.TextChoices):
    WALK = "walk"
    RICKSHAW = "rickshaw"
    BUS = "bus"


class Bathroom(models.TextChoices):
    ATTACHED = "attached"
    SHARED = "shared"


class HouseRule(models.TextChoices):
    NO_SMOKING = "no_smoking"
    GUESTS_DAYTIME = "guests_daytime"
    NO_PETS = "no_pets"
    COOKING_ALLOWED = "cooking_allowed"
    QUIET_HOURS = "quiet_hours"


class ListerKind(models.TextChoices):
    OWNER = "owner"
    MANAGER = "manager"
    TENANT = "tenant"


class Review(models.TextChoices):
    DRAFT = "draft"
    IN_REVIEW = "in_review"
    APPROVED = "approved"
    REJECTED = "rejected"


class Availability(models.TextChoices):
    AVAILABLE = "available"
    PAUSED = "paused"
    RENTED = "rented"


class PhotoKind(models.TextChoices):
    ROOM = "room"
    BUILDING = "building"
    VIEW = "view"
    COMMON = "common"


class Listing(models.Model):
    """One vacant seat, room, mess place or flat. Review and availability are independent states."""

    public_id = models.SlugField(unique=True, max_length=24)
    category = models.CharField(max_length=8, choices=Category.choices)
    # A geo block slug; geo is reached through its services, never a foreign key into its tables.
    block = models.SlugField(max_length=40)
    # The exact spot. Private: never in a public response or the search projection.
    location = models.PointField(srid=4326, null=True, blank=True)
    gender = models.CharField(max_length=8, choices=Gender.choices)
    rent = models.PositiveIntegerField()
    # null means "not stated yet": shown as unknown, never as zero.
    service_charge = models.PositiveIntegerField(null=True, blank=True)
    utilities_estimate = models.PositiveIntegerField(null=True, blank=True)
    advance_months = models.PositiveSmallIntegerField(null=True, blank=True)
    features = ArrayField(
        models.CharField(max_length=16, choices=Feature.choices), default=list, blank=True
    )
    available_from = models.DateField()
    # The account (identity public id) that listed the place, and how it is related to it.
    lister = models.SlugField(max_length=24, blank=True, db_index=True)
    lister_kind = models.CharField(
        max_length=8, choices=ListerKind.choices, default=ListerKind.OWNER
    )
    floor = models.PositiveSmallIntegerField(default=0, help_text="0 is the ground floor.")
    floors = models.PositiveSmallIntegerField(default=1)
    bathroom = models.CharField(max_length=8, choices=Bathroom.choices, default=Bathroom.SHARED)
    # For seats: how many people share the room, including the new renter.
    room_share = models.PositiveSmallIntegerField(null=True, blank=True)
    size_sqft = models.PositiveIntegerField(null=True, blank=True)
    min_stay_months = models.PositiveSmallIntegerField(null=True, blank=True)
    # null when the building has no gate time.
    gate_closes_at = models.TimeField(null=True, blank=True)
    rules = ArrayField(
        models.CharField(max_length=16, choices=HouseRule.choices), default=list, blank=True
    )
    review = models.CharField(max_length=12, choices=Review.choices, default=Review.DRAFT)
    availability = models.CharField(
        max_length=12, choices=Availability.choices, default=Availability.AVAILABLE
    )
    # When the lister last confirmed the place is still vacant.
    confirmed_at = models.DateTimeField(null=True, blank=True)
    # Optimistic concurrency: writes carry the version they read; a stale write gets 409.
    version = models.PositiveIntegerField(default=1)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["public_id"]

    def __str__(self) -> str:
        return self.public_id


class Commute(models.Model):
    """Travel time to a common destination. The first one is shown on search cards."""

    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="commutes")
    to = models.CharField(max_length=16, choices=CommutePlace.choices)
    minutes = models.PositiveSmallIntegerField()
    mode = models.CharField(max_length=8, choices=TravelMode.choices)
    position = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["listing_id", "position", "id"]

    def __str__(self) -> str:
        return f"{self.listing_id} to {self.to}"


class Photo(models.Model):
    listing = models.ForeignKey(Listing, on_delete=models.CASCADE, related_name="photos")
    url = models.URLField(max_length=500)
    kind = models.CharField(max_length=12, choices=PhotoKind.choices)
    position = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["listing_id", "position", "id"]

    def __str__(self) -> str:
        return f"{self.listing_id} #{self.position}"
