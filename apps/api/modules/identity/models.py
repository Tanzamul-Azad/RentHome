import secrets

from django.conf import settings
from django.contrib.postgres.fields import ArrayField
from django.db import models


def new_public_id() -> str:
    return f"u-{secrets.token_hex(5)}"


class Intent(models.TextChoices):
    FIND = "find"
    LIST = "list"
    BOTH = "both"


class Gender(models.TextChoices):
    WOMAN = "woman"
    MAN = "man"
    UNSAID = "unsaid"


class Occupation(models.TextChoices):
    STUDENT = "student"
    JOB = "job"
    OTHER = "other"


class Account(models.Model):
    """A person's profile next to Django's user (which holds the email and password hash).

    `public_id` is the only id that leaves this module. The phone number never leaves it in full.
    """

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="account"
    )
    public_id = models.SlugField(unique=True, max_length=24, default=new_public_id)
    # 11 Latin digits (01XXXXXXXXX); verified by an SMS code before it is stored.
    phone = models.CharField(max_length=11, unique=True, null=True, blank=True)
    first_name = models.CharField(max_length=40, blank=True)
    # The same first name in Bangla script, when the person gives one; shown on bn pages.
    first_name_bn = models.CharField(max_length=40, blank=True)
    last_name = models.CharField(max_length=40, blank=True)
    intent = models.CharField(max_length=8, choices=Intent.choices, blank=True)
    gender = models.CharField(max_length=8, choices=Gender.choices, blank=True)
    occupation = models.CharField(max_length=8, choices=Occupation.choices, blank=True)
    institution = models.CharField(max_length=80, blank=True)
    profile_complete = models.BooleanField(default=False)
    # Consent: when the person confirmed they are 18 or older and accepted the terms.
    terms_accepted_at = models.DateTimeField(null=True, blank=True)
    # A consented public thumbnail under /media/avatars/, or empty.
    avatar_path = models.CharField(max_length=120, blank=True)
    # Median reply time to enquiries. Set by staff until messaging measures it.
    replies_within_hours = models.PositiveSmallIntegerField(null=True, blank=True)
    # The language the person signed up in, for messages sent outside a page (bn or en).
    language = models.CharField(max_length=2, default="en")
    created_at = models.DateTimeField(auto_now_add=True)
    version = models.PositiveIntegerField(default=1)

    def __str__(self) -> str:
        return self.public_id


class SecondStep(models.Model):
    """A member of staff's authenticator app. The secret itself is never stored: it is made from
    this salt and the server's key (second_step.py)."""

    account = models.OneToOneField(Account, on_delete=models.CASCADE, related_name="second_step")
    salt = models.CharField(max_length=40)
    # When the first correct code came; until then the secret may be shown.
    confirmed_at = models.DateTimeField(null=True, blank=True)
    # The period of the last accepted code, so no code works twice.
    last_counter = models.BigIntegerField(default=0)

    def __str__(self) -> str:
        return f"Second step of {self.account}"


class SocialLogin(models.Model):
    """A Google account that signs in to this account."""

    account = models.ForeignKey(Account, on_delete=models.CASCADE, related_name="social_logins")
    provider = models.CharField(max_length=8)
    # The provider's own id for the person, which stays the same when their email changes.
    subject = models.CharField(max_length=255)
    created_at = models.DateTimeField()

    class Meta:
        constraints = [
            models.UniqueConstraint(fields=["provider", "subject"], name="one_account_per_login"),
            models.UniqueConstraint(fields=["account", "provider"], name="one_login_per_provider"),
        ]

    def __str__(self) -> str:
        return f"{self.provider} sign-in of {self.account_id}"


class Preferences(models.Model):
    """What a renter is looking for, from sign-up. Every part may stay empty."""

    account = models.OneToOneField(Account, on_delete=models.CASCADE, related_name="preferences")
    categories = ArrayField(models.CharField(max_length=8), default=list, blank=True)
    areas = ArrayField(models.CharField(max_length=40), default=list, blank=True)
    max_budget = models.PositiveIntegerField(null=True, blank=True)
    move_in = models.CharField(max_length=12, blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "preferences"

    def __str__(self) -> str:
        return f"Preferences of {self.account_id}"


class CodeChallenge(models.Model):
    """One sign-in code sent to a phone or email. Only a keyed hash of the code is stored."""

    channel = models.CharField(max_length=8)
    destination = models.CharField(max_length=254)
    code_hash = models.CharField(max_length=64)
    created_at = models.DateTimeField()
    expires_at = models.DateTimeField()
    attempts_left = models.PositiveSmallIntegerField()
    locked_until = models.DateTimeField(null=True, blank=True)
    used_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["destination", "-created_at"], name="code_latest")]

    def __str__(self) -> str:
        return f"{self.channel} code at {self.created_at:%Y-%m-%d %H:%M}"


class EventKind(models.TextChoices):
    SIGNED_IN = "signed_in"
    SIGN_IN_FAILED = "sign_in_failed"
    LOCKED = "locked"
    SIGNED_OUT = "signed_out"
    SUSPENDED = "suspended"
    RESTORED = "restored"
    DELETED = "deleted"


class SecurityEvent(models.Model):
    """What happened to an account's sign-in, for support staff and lock-outs.

    Only a network prefix of the address is kept (/24 for IPv4, /48 for IPv6) and a shortened
    browser name, never the full address. Kept 180 days.
    """

    account = models.SlugField(max_length=24, blank=True)
    kind = models.CharField(max_length=16, choices=EventKind.choices)
    # sms, email, password, google or app (the staff second step).
    method = models.CharField(max_length=8, blank=True)
    network = models.CharField(max_length=49, blank=True)
    user_agent = models.CharField(max_length=160, blank=True)
    # The staff member who suspended or restored the account.
    by = models.CharField(max_length=150, blank=True)
    at = models.DateTimeField(db_index=True)

    class Meta:
        ordering = ["-at"]
        indexes = [models.Index(fields=["account", "kind", "at"], name="security_event_lookup")]

    def __str__(self) -> str:
        return f"{self.kind} {self.account or '-'} at {self.at:%Y-%m-%d %H:%M}"
