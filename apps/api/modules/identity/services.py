"""The identity module's public interface. Other modules call these, never the models.

Sign-in is by a 6-digit code sent to a phone (SMS) or an email, or by email and password. A new
account is created on the first verified code. Only `public_id` and masked contact details leave
this module.
"""

import hashlib
import hmac
import re
import secrets
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Any, Literal

from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.contrib.auth.models import User
from django.db import transaction

from common import events
from common.problems import ApiProblem
from modules.notifications import services as notifications
from modules.notifications import templates

from .models import Account, CodeChallenge, Preferences

Channel = Literal["sms", "email"]
Lang = Literal["bn", "en"]

PHONE = re.compile(r"^01[3-9]\d{8}$")
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def normalize(channel: str, to: str) -> str:
    """The destination as stored: 11 digits for a phone, lower case for an email."""
    value = to.strip()
    if channel == "sms":
        digits = re.sub(r"[\s-]", "", value)
        if digits.startswith("+880"):
            digits = "0" + digits[4:]
        if PHONE.fullmatch(digits):
            return digits
    elif channel == "email" and len(value) <= 254 and EMAIL.fullmatch(value):
        return value.lower()
    raise ApiProblem(400, "INVALID_INPUT")


def _hash(destination: str, code: str) -> str:
    key = settings.SECRET_KEY.encode()
    return hmac.new(key, f"{destination}:{code}".encode(), hashlib.sha256).hexdigest()


def _new_code() -> str:
    fixed = str(settings.AUTH_TEST_CODE)
    return fixed if fixed else f"{secrets.randbelow(1_000_000):06d}"


def _seconds(delta: timedelta) -> int:
    return max(1, int(delta.total_seconds() + 0.999))


@transaction.atomic
def request_code(channel: Channel, to: str, lang: Lang, now: datetime) -> tuple[int, int]:
    """Send a new code. Returns (seconds it works, seconds until another may be sent)."""
    destination = normalize(channel, to)
    recent = list(
        CodeChallenge.objects.select_for_update().filter(
            destination=destination, created_at__gte=now - timedelta(hours=1)
        )
    )
    latest = recent[0] if recent else None
    if latest and latest.locked_until and latest.locked_until > now:
        raise ApiProblem(429, "RATE_LIMITED", retryAfter=_seconds(latest.locked_until - now))
    resend = timedelta(seconds=settings.AUTH_CODE_RESEND)
    if latest and latest.created_at + resend > now:
        raise ApiProblem(429, "RATE_LIMITED", retryAfter=_seconds(latest.created_at + resend - now))
    if len(recent) >= settings.AUTH_CODES_PER_HOUR:
        oldest = recent[-1].created_at
        raise ApiProblem(
            429, "RATE_LIMITED", retryAfter=_seconds(oldest + timedelta(hours=1) - now)
        )

    code = _new_code()
    ttl = settings.AUTH_CODE_TTL
    CodeChallenge.objects.filter(destination=destination, used_at__isnull=True).update(
        expires_at=now
    )
    CodeChallenge.objects.create(
        channel=channel,
        destination=destination,
        code_hash=_hash(destination, code),
        created_at=now,
        expires_at=now + timedelta(seconds=ttl),
        attempts_left=settings.AUTH_CODE_ATTEMPTS,
    )
    text = templates.SIGN_IN_CODE[lang].format(code=code)
    if channel == "sms":
        notifications.send_sms(destination, text, "sign_in_code")
    else:
        notifications.send_email(destination, templates.SIGN_IN_SUBJECT[lang], text, "sign_in_code")
    return ttl, settings.AUTH_CODE_RESEND


def verify_code(
    channel: Channel, to: str, code: str, lang: Lang, now: datetime
) -> tuple[User, bool]:
    """The account for a correct code, and whether it was just created.

    Wrong tries are saved even though the call then fails, so this is not one transaction.
    """
    destination = normalize(channel, to)
    challenge = CodeChallenge.objects.filter(destination=destination, used_at__isnull=True).first()
    if challenge is None or challenge.expires_at <= now:
        raise ApiProblem(400, "CODE_EXPIRED")
    if challenge.locked_until and challenge.locked_until > now:
        raise ApiProblem(
            429, "TOO_MANY_ATTEMPTS", retryAfter=_seconds(challenge.locked_until - now)
        )
    if not hmac.compare_digest(challenge.code_hash, _hash(destination, code)):
        challenge.attempts_left = max(0, challenge.attempts_left - 1)
        if challenge.attempts_left == 0:
            lock = timedelta(seconds=settings.AUTH_CODE_LOCK)
            challenge.locked_until = now + lock
            challenge.save(update_fields=["attempts_left", "locked_until"])
            raise ApiProblem(429, "TOO_MANY_ATTEMPTS", retryAfter=_seconds(lock))
        challenge.save(update_fields=["attempts_left"])
        raise ApiProblem(400, "WRONG_CODE", attemptsLeft=challenge.attempts_left)

    with transaction.atomic():
        challenge.used_at = now
        challenge.save(update_fields=["used_at"])
        if channel == "sms":
            found = Account.objects.select_related("user").filter(phone=destination).first()
            if found:
                return found.user, False
            return _create(lang, phone=destination).user, True
        user = User.objects.filter(email__iexact=destination).first()
        if user:
            account_of(user)
            return user, False
        return _create(lang, email=destination).user, True


# Checked against when no account has the email, so a wrong email takes as long as a wrong password.
_DUMMY_HASH = make_password(secrets.token_urlsafe(16))


def password_user(email: str, password: str) -> User:
    user = User.objects.filter(email__iexact=email.strip()).first()
    if user is None or not user.has_usable_password():
        User(password=_DUMMY_HASH).check_password(password)
        raise ApiProblem(400, "INVALID_CREDENTIALS")
    if not user.check_password(password) or not user.is_active:
        raise ApiProblem(400, "INVALID_CREDENTIALS")
    account_of(user)
    return user


def _create(lang: Lang, *, phone: str | None = None, email: str | None = None) -> Account:
    account = Account(phone=phone, language=lang)
    user = User.objects.create_user(username=account.public_id, email=email or "")
    user.set_unusable_password()
    user.save(update_fields=["password"])
    account.user = user
    account.save()
    return account


def account_of(user: User) -> Account:
    """The account of a signed-in user; staff users made with createsuperuser get one lazily."""
    account, _ = Account.objects.get_or_create(user=user)
    return account


def account_id(user: Any) -> str | None:
    """The public id of a request's user, or None when signed out."""
    if not getattr(user, "is_authenticated", False):
        return None
    return account_of(user).public_id


def session_user(user: User) -> dict[str, Any]:
    """The signed-in person as packages/contracts SessionUser."""
    account = account_of(user)
    return {
        "id": account.public_id,
        "firstName": account.first_name or None,
        "avatarPath": account.avatar_path or None,
        "phoneMasked": notifications.mask(account.phone) if account.phone else None,
        "email": user.email or None,
        "intent": account.intent or None,
        "profileComplete": account.profile_complete,
    }


def save_profile(user: User, data: dict[str, Any], now: datetime) -> dict[str, Any]:
    """Sign-up step "About you" (packages/contracts ProfileInput, already validated)."""
    account = account_of(user)
    account.first_name = data["firstName"]
    account.last_name = data["lastName"]
    account.intent = data["intent"]
    account.gender = data["gender"]
    account.occupation = data["occupation"] or ""
    account.institution = data["institution"] or ""
    account.profile_complete = True
    account.terms_accepted_at = account.terms_accepted_at or now
    account.version += 1
    account.save()
    events.publish(events.ACCOUNT_CHANGED, account.public_id)
    return session_user(user)


def save_preferences(user: User, data: dict[str, Any]) -> None:
    """Sign-up step "What you're looking for" (packages/contracts PreferencesInput)."""
    Preferences.objects.update_or_create(
        account=account_of(user),
        defaults={
            "categories": data["categories"],
            "areas": data["areas"],
            "max_budget": data["maxBudget"],
            "move_in": data["moveIn"] or "",
            "sms_alerts": data["smsAlerts"],
            "email_alerts": data["emailAlerts"],
        },
    )


@dataclass(frozen=True)
class Lister:
    """What a listing page may show about the person who listed it."""

    first_name_bn: str
    first_name_en: str
    avatar_path: str | None
    since_year: int
    replies_within_hours: int | None


def lister(public_id: str) -> Lister | None:
    account = Account.objects.filter(public_id=public_id).first()
    if account is None or not account.first_name:
        return None
    return Lister(
        first_name_bn=account.first_name_bn or account.first_name,
        first_name_en=account.first_name,
        avatar_path=account.avatar_path or None,
        since_year=account.created_at.year,
        replies_within_hours=account.replies_within_hours,
    )


@dataclass(frozen=True)
class Contact:
    """Where to send someone their own alerts. Never shown to anyone else."""

    phone: str | None
    email: str | None
    lang: Lang


def contact(public_id: str) -> Contact | None:
    account = Account.objects.select_related("user").filter(public_id=public_id).first()
    if account is None:
        return None
    lang: Lang = "bn" if account.language == "bn" else "en"
    return Contact(phone=account.phone, email=account.user.email or None, lang=lang)


def ensure_sample_account(
    public_id: str,
    *,
    first_name: str,
    first_name_bn: str = "",
    email: str = "",
    phone: str | None = None,
    password: str | None = None,
    replies_within_hours: int | None = None,
) -> str:
    """Create or update a synthetic account for sample data. Development only (seed_sample)."""
    account = Account.objects.select_related("user").filter(public_id=public_id).first()
    if account is None:
        user = User.objects.create_user(username=public_id, email=email)
        account = Account(user=user, public_id=public_id)
    user = account.user
    user.email = email
    if password:
        user.set_password(password)
    else:
        user.set_unusable_password()
    user.save()
    account.phone = phone
    account.first_name = first_name
    account.first_name_bn = first_name_bn
    account.intent = account.intent or "find"
    account.profile_complete = True
    account.replies_within_hours = replies_within_hours
    account.save()
    events.publish(events.ACCOUNT_CHANGED, account.public_id)
    return account.public_id
