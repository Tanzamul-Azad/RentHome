from django.db import models


class Role(models.TextChoices):
    RENTER = "renter"
    OWNER = "owner"


class Status(models.TextChoices):
    WAITING = "waiting"
    PUBLISHED = "published"
    DECLINED = "declined"


class Story(models.Model):
    """How it went for one person, in their own words. One per account, shown with their first name
    only after staff read it (Django Admin). Changing the words sends it back to be read again."""

    # The writer's account (identity public id).
    account = models.SlugField(max_length=24, unique=True)
    role = models.CharField(max_length=6, choices=Role.choices)
    text = models.TextField(max_length=280)
    # The area they rent or let in (geo slug), when they want it shown.
    area = models.SlugField(max_length=40, blank=True)
    language = models.CharField(max_length=2, default="en")
    status = models.CharField(max_length=9, choices=Status.choices, default=Status.WAITING)
    # Loaded by seed_sample: every page that shows it says it is a sample.
    sample = models.BooleanField(default=False, editable=False)
    written_at = models.DateTimeField()
    decided_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-written_at", "-id"]
        verbose_name_plural = "stories"
        indexes = [models.Index(fields=["status", "-written_at"], name="story_shown")]

    def __str__(self) -> str:
        return f"{self.account}: {self.text[:40]}"
