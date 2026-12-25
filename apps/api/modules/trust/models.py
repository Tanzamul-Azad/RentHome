import secrets

from django.db import models


def new_reference() -> str:
    return f"R-{secrets.token_hex(4).upper()}"


class Reason(models.TextChoices):
    TAKEN = "taken"
    INCORRECT = "incorrect"
    SCAM = "scam"
    HARASSMENT = "harassment"
    OTHER = "other"


class Status(models.TextChoices):
    OPEN = "open"
    ACTIONED = "actioned"
    DISMISSED = "dismissed"


class Report(models.Model):
    """A report about a listing, from anyone. Staff decide it in Django Admin with a reason."""

    reference = models.CharField(max_length=12, unique=True, default=new_reference)
    listing = models.SlugField(max_length=24, db_index=True)
    reason = models.CharField(max_length=12, choices=Reason.choices)
    details = models.TextField(max_length=500, blank=True)
    # The reporter's account (identity public id), when signed in.
    reporter = models.SlugField(max_length=24, blank=True)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.OPEN)
    decision_note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    decided_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["status", "created_at"], name="report_queue")]

    def __str__(self) -> str:
        return self.reference


def new_question_reference() -> str:
    return f"Q-{secrets.token_hex(4).upper()}"


class Topic(models.TextChoices):
    ACCOUNT = "account"
    PRIVACY = "privacy"
    LISTING = "listing"
    OTHER = "other"


class Question(models.Model):
    """Something a person wrote to the team from the help page. Staff answer it in the console,
    which emails the answer when they left an email address. Kept 180 days after the answer."""

    reference = models.CharField(max_length=12, unique=True, default=new_question_reference)
    topic = models.CharField(max_length=8, choices=Topic.choices)
    text = models.TextField(max_length=1000)
    # An email address or an 11-digit mobile number, as the person gave it.
    reply_to = models.CharField(max_length=254)
    language = models.CharField(max_length=2, default="en")
    # The writer's account (identity public id), when signed in.
    account = models.SlugField(max_length=24, blank=True, db_index=True)
    answer = models.TextField(max_length=2000, blank=True)
    created_at = models.DateTimeField()
    answered_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["answered_at", "created_at"]

    def __str__(self) -> str:
        return self.reference
