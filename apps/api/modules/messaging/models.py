import secrets

from django.contrib.postgres.fields import ArrayField
from django.db import models


def new_conversation_id() -> str:
    # Long enough that nobody finds another conversation by guessing.
    return f"c-{secrets.token_hex(9)}"


class Conversation(models.Model):
    """One renter and one lister talking about one place."""

    public_id = models.SlugField(unique=True, max_length=24, default=new_conversation_id)
    listing = models.SlugField(max_length=24, db_index=True)
    # Account public ids. Empty once that person deleted their account.
    renter = models.SlugField(max_length=24, blank=True, db_index=True)
    lister = models.SlugField(max_length=24, blank=True, db_index=True)
    # Who stopped the conversation, if anyone. Only they can open it again.
    blocked_by = models.SlugField(max_length=24, blank=True)
    renter_read_at = models.DateTimeField(null=True, blank=True)
    lister_read_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField()
    last_at = models.DateTimeField()

    class Meta:
        ordering = ["-last_at", "-id"]
        constraints = [
            models.UniqueConstraint(
                fields=["listing", "renter"],
                condition=~models.Q(renter=""),
                name="one_conversation_per_place",
            ),
        ]

    def __str__(self) -> str:
        return self.public_id


class VisitState(models.TextChoices):
    ASKED = "asked"
    AGREED = "agreed"
    DECLINED = "declined"
    CANCELLED = "cancelled"
    # Another time was suggested instead.
    CHANGED = "changed"


class Message(models.Model):
    """Words, a time to visit the place, or the answer to one (`visit_of`)."""

    conversation = models.ForeignKey(
        Conversation, on_delete=models.CASCADE, related_name="messages"
    )
    sender = models.SlugField(max_length=24, blank=True)
    # Empty when the message is a visit or its answer: screens word those in the reader's language.
    text = models.TextField(max_length=1000, blank=True)
    visit_at = models.DateTimeField(null=True, blank=True)
    visit_state = models.CharField(max_length=10, choices=VisitState.choices, blank=True)
    visit_of = models.ForeignKey("self", on_delete=models.CASCADE, null=True, blank=True)
    # Warnings shown to the person who receives it (signals.py).
    warnings = ArrayField(models.CharField(max_length=16), default=list, blank=True)
    sent_at = models.DateTimeField()

    class Meta:
        ordering = ["sent_at", "id"]
        indexes = [models.Index(fields=["conversation", "sent_at"], name="message_thread")]

    def __str__(self) -> str:
        return f"{self.conversation_id} at {self.sent_at:%Y-%m-%d %H:%M}"


class Reveal(models.Model):
    """A renter asked for a lister's number and saw it. Kept to limit collecting numbers and to
    answer "who has my number?"."""

    listing = models.SlugField(max_length=24)
    renter = models.SlugField(max_length=24)
    lister = models.SlugField(max_length=24, db_index=True)
    at = models.DateTimeField()

    class Meta:
        ordering = ["-at"]
        constraints = [
            models.UniqueConstraint(fields=["listing", "renter"], name="revealed_once"),
        ]

    def __str__(self) -> str:
        return f"{self.renter} saw the number for {self.listing}"
