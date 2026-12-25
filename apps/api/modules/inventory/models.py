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
    DU = "du", "Dhaka University"
    BUET = "buet", "BUET"
    JNU = "jnu", "Jagannath University"
    NSU = "nsu", "North South University"
    EWU = "ewu", "East West University"
    BRACU = "bracu", "BRAC University"
    FARMGATE = "farmgate", "Farmgate"
    MOTIJHEEL = "motijheel", "Motijheel"
    GULSHAN1 = "gulshan1", "Gulshan 1"
    BANANI = "banani", "Banani"
    MIRPUR10 = "mirpur10", "Mirpur 10"
    UTTARA = "uttara", "Uttara House Building"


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


class ListerOption(models.TextChoices):
    """What the list flow asks beyond the searchable features: who the place suits, two house
    rules, and what the building and the household have."""

    STUDENT = "student"
    WORKER = "worker"
    BACHELOR = "bachelor", "Bachelors welcome"
    FAMILY = "family"
    SMOKE = "smoke", "No smoking"
    GUESTS = "guests", "Daytime guests only"
    WATER = "water", "24-hour water"
    CYLINDER = "cylinder", "Cylinder gas"
    GENERATOR = "generator"
    PREPAID = "prepaid", "Prepaid electricity meter"
    GUARD = "guard"
    CCTV = "cctv", "CCTV"
    PARKING = "parking"
    ROOF = "roof"
    BALCONY = "balcony"
    COOK = "cook", "Cook (bua)"
    FRIDGE = "fridge"


SUITS = (
    ListerOption.STUDENT,
    ListerOption.WORKER,
    ListerOption.BACHELOR,
    ListerOption.FAMILY,
)
OPTION_RULES = {
    ListerOption.SMOKE: HouseRule.NO_SMOKING,
    ListerOption.GUESTS: HouseRule.GUESTS_DAYTIME,
}


class Review(models.TextChoices):
    DRAFT = "draft"
    IN_REVIEW = "in_review"
    APPROVED = "approved"
    REJECTED = "rejected"


class Availability(models.TextChoices):
    AVAILABLE = "available"
    PAUSED = "paused"
    RENTED = "rented"


class Decision(models.TextChoices):
    APPROVED = "approved"
    SENT_BACK = "sent_back"


class SentBackReason(models.TextChoices):
    """Why a place goes back to its lister; their workspace shows it in their language."""

    PHOTOS = "photos", "Photos missing, dark or not of this place"
    COST = "cost", "A cost is missing or looks wrong"
    FACTS = "facts", "A fact does not match the place"
    PERMISSION = "permission", "The right to list it is not shown yet"
    DUPLICATE = "duplicate", "Already listed"
    OTHER = "other", "Something else (see the note)"


class PhotoKind(models.TextChoices):
    ROOM = "room"
    BUILDING = "building"
    VIEW = "view"
    COMMON = "common"


class Listing(models.Model):
    """One vacant seat, room, mess place or flat. Review and availability are independent states."""

    public_id = models.SlugField(unique=True, max_length=24)
    # Blank or null only while a lister's draft is unfinished; submitting requires them.
    category = models.CharField(max_length=8, choices=Category.choices, blank=True)
    # A geo block slug; geo is reached through its services, never a foreign key into its tables.
    block = models.SlugField(max_length=40, blank=True)
    # The exact spot. Private: never in a public response or the search projection.
    location = models.PointField(srid=4326, null=True, blank=True)
    gender = models.CharField(max_length=8, choices=Gender.choices, blank=True)
    rent = models.PositiveIntegerField(null=True, blank=True)
    # null means "not stated yet": shown as unknown, never as zero.
    service_charge = models.PositiveIntegerField(null=True, blank=True)
    utilities_estimate = models.PositiveIntegerField(null=True, blank=True)
    advance_months = models.PositiveSmallIntegerField(null=True, blank=True)
    features = ArrayField(
        models.CharField(max_length=16, choices=Feature.choices), default=list, blank=True
    )
    available_from = models.DateField(null=True, blank=True)
    # The account (identity public id) that listed the place, and how it is related to it.
    lister = models.SlugField(max_length=24, blank=True, db_index=True)
    declared_at = models.DateTimeField(null=True, blank=True)
    lister_kind = models.CharField(
        max_length=8, choices=ListerKind.choices, default=ListerKind.OWNER
    )
    floor = models.PositiveSmallIntegerField(
        null=True, blank=True, help_text="0 is the ground floor."
    )
    floors = models.PositiveSmallIntegerField(null=True, blank=True)
    bathroom = models.CharField(max_length=8, choices=Bathroom.choices, blank=True)
    # For seats: how many people share the room, including the new renter.
    room_share = models.PositiveSmallIntegerField(null=True, blank=True)
    size_sqft = models.PositiveIntegerField(null=True, blank=True)
    min_stay_months = models.PositiveSmallIntegerField(null=True, blank=True)
    # null when the building has no gate time.
    gate_closes_at = models.TimeField(null=True, blank=True)
    rules = ArrayField(
        models.CharField(max_length=16, choices=HouseRule.choices), default=list, blank=True
    )
    # Who the place suits and what the building has, as the list flow asks (ListerOption).
    options = ArrayField(
        models.CharField(max_length=12, choices=ListerOption.choices), default=list, blank=True
    )
    # How renters may reach the lister once they ask to: never public before an explicit reveal.
    contact_reveal = models.BooleanField(default=False)
    contact_whatsapp = models.BooleanField(default=False)
    # When calls are welcome, in the lister's words ("after 6 pm").
    contact_hours = models.CharField(max_length=60, blank=True)
    review = models.CharField(max_length=12, choices=Review.choices, default=Review.DRAFT)
    availability = models.CharField(
        max_length=12, choices=Availability.choices, default=Availability.AVAILABLE
    )
    # When the lister last confirmed the place is still vacant.
    confirmed_at = models.DateTimeField(null=True, blank=True)
    # When it was last sent for review, for the queue's order and the review-time measure.
    submitted_at = models.DateTimeField(null=True, blank=True)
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
    # A path on this site for uploaded photos (/media/listings/...), or a full https address.
    url = models.CharField(max_length=500)
    kind = models.CharField(max_length=12, choices=PhotoKind.choices)
    # What the picture looks like in 64 bits, to find the same photo on another listing.
    fingerprint = models.BigIntegerField(null=True, blank=True, db_index=True, editable=False)
    position = models.PositiveSmallIntegerField(default=0)

    class Meta:
        ordering = ["listing_id", "position", "id"]

    def __str__(self) -> str:
        return f"{self.listing_id} #{self.position}"


class ReviewDecision(models.Model):
    """One staff decision on a submitted place. Never changed or deleted: it is the audit trail,
    so it names the listing by its public id and outlives it."""

    listing = models.SlugField(max_length=24, db_index=True)
    # The listing version the decision was about.
    version = models.PositiveIntegerField()
    decision = models.CharField(max_length=10, choices=Decision.choices)
    reason = models.CharField(max_length=12, choices=SentBackReason.choices, blank=True)
    # Shown to the lister, so it is written for them.
    note = models.CharField(max_length=500, blank=True)
    # The staff account (identity public id) that decided.
    reviewer = models.SlugField(max_length=24)
    submitted_at = models.DateTimeField(null=True, blank=True)
    decided_at = models.DateTimeField()

    class Meta:
        ordering = ["-decided_at", "-id"]

    def __str__(self) -> str:
        return f"{self.listing} {self.decision}"
