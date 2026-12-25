import secrets
import uuid

from django.db import models


def new_reference() -> str:
    return f"M-{secrets.token_hex(4).upper()}"


class Kind(models.TextChoices):
    INCOME = "income"
    EXPENSE = "expense"


class Category(models.TextChoices):
    # Income
    PRO = "pro"
    BOOST = "boost"
    BOARD = "board"
    SPONSOR = "sponsor"
    # Expense
    HOSTING = "hosting"
    MESSAGES = "messages"
    VISITS = "visits"
    MARKETING = "marketing"
    PEOPLE = "people"
    # Either
    OTHER = "other"


CATEGORIES: dict[str, tuple[Category, ...]] = {
    Kind.INCOME: (
        Category.PRO,
        Category.BOOST,
        Category.BOARD,
        Category.SPONSOR,
        Category.OTHER,
    ),
    Kind.EXPENSE: (
        Category.HOSTING,
        Category.MESSAGES,
        Category.VISITS,
        Category.MARKETING,
        Category.PEOPLE,
        Category.OTHER,
    ),
}


class Method(models.TextChoices):
    BKASH = "bkash"
    NAGAD = "nagad"
    BANK = "bank"
    CARD = "card"
    CASH = "cash"


class Entry(models.Model):
    """One amount that came in or went out, written down by staff. The database refuses to change
    or delete a row (migration 0001): a mistake is undone by a second entry that reverses it."""

    reference = models.CharField(max_length=12, unique=True, default=new_reference)
    kind = models.CharField(max_length=7, choices=Kind.choices)
    category = models.CharField(max_length=9, choices=Category.choices)
    # Whole taka. A reversal carries the same amount and is taken away from the totals.
    amount = models.PositiveIntegerField()
    method = models.CharField(max_length=5, choices=Method.choices)
    note = models.CharField(max_length=200, blank=True)
    happened_on = models.DateField(db_index=True)
    reverses = models.OneToOneField(
        "self", on_delete=models.PROTECT, null=True, blank=True, related_name="reversed_by"
    )
    # The staff account (identity public id).
    recorded_by = models.SlugField(max_length=24)
    recorded_at = models.DateTimeField()

    class Meta:
        ordering = ["-happened_on", "-id"]
        verbose_name_plural = "entries"

    def __str__(self) -> str:
        return self.reference


class Fee(models.Model):
    """One collection per newly approved owner listing. Outstanding fees fail closed."""

    reference = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    listing = models.SlugField(max_length=24, unique=True)
    payer = models.SlugField(max_length=24, db_index=True)
    amount = models.PositiveIntegerField(default=299)
    state = models.CharField(max_length=10, default="due")
    receipt = models.OneToOneField(Entry, null=True, on_delete=models.PROTECT)
    settlement = models.CharField(max_length=96, unique=True, null=True)  # noqa: DJ001
    checked_at = models.DateTimeField(null=True)

    def __str__(self) -> str:
        return str(self.reference)
