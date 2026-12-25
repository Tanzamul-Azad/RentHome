"""The identity module's public interface. Other modules call these, never the models.

Sign-in is by a 6-digit code sent to a phone (SMS) or an email, by email and password, or with
Google. A new account is created on the first verified code or Google sign-in. Only `public_id`
and masked contact details leave this module.
"""

import hashlib
import hmac
import re
import secrets
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from typing import Any, Literal
from urllib.parse import urlencode

from django.conf import settings
from django.contrib.auth.hashers import make_password
from django.contrib.auth.models import Group, User
from django.db import transaction

from common import events
from common.days import per_day
from common.problems import ApiProblem
from modules.notifications import services as notifications
from modules.notifications import templates

from . import google, security
from .google import GooglePerson
from .models import Account, CodeChallenge, EventKind, Preferences, SecondStep, SocialLogin
from .roles import sections_of
from .security import NO_CLIENT, Client
from .staff import full_names as full_names
from .staff import ids_matching as ids_matching
from .staff import set_suspended as set_suspended

Channel = Literal["sms", "email"]
Lang = Literal["bn", "en"]

PHONE = re.compile(r"^01[3-9]\d{8}$")
EMAIL = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


def sign_in_methods() -> list[str]:
    """The ways in that work on this server right now, in the order to offer them."""
    ways = {
        "sms": notifications.sms_available(),
        "google": google.available(),
        "email": notifications.email_available(),
    }
    return [way for way, works in ways.items() if works]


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
    if channel == "email" and not notifications.email_available():
        raise ApiProblem(503, "EMAIL_UNAVAILABLE")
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
    channel: Channel, to: str, code: str, lang: Lang, now: datetime, client: Client = NO_CLIENT
) -> tuple[User, bool]:
    """The account for a correct code, and whether it was just created.

    Wrong tries are saved even though the call then fails, so this is not one transaction.
    """
    user, is_new = _code_user(channel, to, code, lang, now)
    _signed_in(user, channel, now, client)
    return user, is_new


def _signed_in(user: User, method: str, now: datetime, client: Client) -> None:
    if not user.is_active:
        raise ApiProblem(403, "ACCOUNT_SUSPENDED")
    security.record(EventKind.SIGNED_IN, account_of(user).public_id, now, client, method=method)


def _code_user(
    channel: Channel, to: str, code: str, lang: Lang, now: datetime
) -> tuple[User, bool]:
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


def password_user(email: str, password: str, now: datetime, client: Client = NO_CLIENT) -> User:
    """The user for a correct email and password. Ten wrong passwords in 15 minutes lock the
    account's password sign-in for the rest of that window (codes still work)."""
    user = User.objects.filter(email__iexact=email.strip()).first()
    if user is None or not user.has_usable_password():
        User(password=_DUMMY_HASH).check_password(password)
        raise ApiProblem(400, "INVALID_CREDENTIALS")
    account = account_of(user).public_id
    lock = security.failure_lock(account, "password", now)
    if lock is not None:
        raise ApiProblem(429, "TOO_MANY_ATTEMPTS", retryAfter=_seconds(lock))
    if not user.check_password(password):
        security.record_failure(account, "password", now, client)
        raise ApiProblem(400, "INVALID_CREDENTIALS")
    _signed_in(user, "password", now, client)
    return user


def google_user(
    person: GooglePerson, lang: Lang, now: datetime, client: Client = NO_CLIENT
) -> tuple[User, bool]:
    """The account of someone Google vouched for, and whether it was just created.

    A Google account seen before keeps its account whatever its email is now. The first time, it
    joins the account that already has the same email, if Google runs that mailbox.
    """
    user, is_new = _google_account(person, lang, now)
    _signed_in(user, "google", now, client)
    return user, is_new


@transaction.atomic
def _google_account(person: GooglePerson, lang: Lang, now: datetime) -> tuple[User, bool]:
    known = (
        SocialLogin.objects.select_related("account__user")
        .filter(provider="google", subject=person.subject)
        .first()
    )
    if known:
        return known.account.user, False
    if person.email is None:
        raise ApiProblem(400, "EMAIL_NOT_VOUCHED")
    user = User.objects.filter(email__iexact=person.email).first()
    is_new = user is None
    if user is None:
        account = _create(lang, email=person.email)
        if person.first_name:
            account.first_name = person.first_name
            account.save(update_fields=["first_name"])
    else:
        account = account_of(user)
        # The mailbox now belongs to another Google account: only a code sent to it decides.
        if account.social_logins.filter(provider="google").exists():
            raise ApiProblem(409, "EMAIL_NOT_VOUCHED")
    SocialLogin.objects.create(
        account=account, provider="google", subject=person.subject, created_at=now
    )
    return account.user, is_new


def signed_out(user: Any, now: datetime, client: Client) -> None:
    if isinstance(user, User):
        security.record(EventKind.SIGNED_OUT, account_of(user).public_id, now, client)


@transaction.atomic
def delete_account(user: User, now: datetime, client: Client) -> None:
    """The person's own request to delete their account. Their contact details, names and
    preferences are erased and the account can no longer sign in; the public id stays so
    reports and decisions about it keep their history."""
    account = account_of(user)
    Preferences.objects.filter(account=account).delete()
    SocialLogin.objects.filter(account=account).delete()
    SecondStep.objects.filter(account=account).delete()
    from common.idempotency import forget_user
    from common.jobs import discard_messages

    forget_user(user.pk)
    destinations = [address for address in (account.phone, user.email) if address]
    CodeChallenge.objects.filter(destination__in=destinations).delete()
    discard_messages(destinations)
    account.phone = None
    account.first_name = account.first_name_bn = account.last_name = ""
    account.institution = account.avatar_path = ""
    account.intent = account.gender = account.occupation = ""
    account.replies_within_hours = None
    account.language = "en"
    account.profile_complete = False
    account.version += 1
    account.save()
    user.email = ""
    user.is_active = False
    user.set_unusable_password()
    user.save(update_fields=["email", "is_active", "password"])
    security.record(EventKind.DELETED, account.public_id, now, client)
    events.publish(events.ACCOUNT_DELETED, account.public_id)
    events.publish(events.ACCOUNT_CHANGED, account.public_id)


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


def signed_in_id(user: Any) -> str:
    """The public id of a request's user, once a permission class let them in."""
    account = account_id(user)
    assert account is not None
    return account


_OPEN_TO = {"woman": "women", "man": "men"}


def own_search(account: Account) -> str:
    """The search a person's own answers describe, as a query string (packages/contracts
    SearchQuery); empty when they told us nothing. Places kept for the other gender are left out."""
    wants = Preferences.objects.filter(account=account).first() or Preferences()
    search = {
        "type": ",".join(wants.categories),
        "area": ",".join(wants.areas),
        "max": str(wants.max_budget or ""),
        _OPEN_TO.get(account.gender, ""): "open",
        "by": wants.move_in if wants.move_in != "later" else "",
    }
    return urlencode({key: value for key, value in search.items() if key and value}, safe=",")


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
        "search": own_search(account),
        # Shows the way to the staff console; every staff call checks the permission again.
        "staff": sections_of(user),
    }


def _set_profile(account: Account, data: dict[str, Any]) -> None:
    if data["firstName"] != account.first_name:
        # The Bangla spelling belonged to the old name.
        account.first_name_bn = ""
    account.first_name = data["firstName"]
    account.last_name = data["lastName"]
    account.intent = data["intent"]
    account.gender = data["gender"]
    account.occupation = data["occupation"] or ""
    account.institution = data["institution"] or ""


def save_profile(user: User, data: dict[str, Any], now: datetime) -> dict[str, Any]:
    """Sign-up step "About you" (packages/contracts ProfileInput, already validated)."""
    account = account_of(user)
    _set_profile(account, data)
    account.profile_complete = True
    account.terms_accepted_at = account.terms_accepted_at or now
    account.version += 1
    account.save()
    events.publish(events.ACCOUNT_CHANGED, account.public_id)
    return session_user(user)


def details(user: User) -> dict[str, Any]:
    """What the person told us, for their own settings page (packages/contracts AccountDetails)."""
    account = account_of(user)
    wants = Preferences.objects.filter(account=account).first() or Preferences()
    return {
        "firstName": account.first_name,
        "lastName": account.last_name,
        "intent": account.intent or None,
        "gender": account.gender or None,
        "occupation": account.occupation or None,
        "institution": account.institution,
        "language": account.language,
        "phoneMasked": notifications.mask(account.phone) if account.phone else None,
        "email": user.email or None,
        "google": account.social_logins.filter(provider="google").exists(),
        "since": account.created_at.isoformat(),
        "version": account.version,
        "preferences": {
            "categories": wants.categories,
            "areas": wants.areas,
            "maxBudget": wants.max_budget,
            "moveIn": wants.move_in or None,
        },
        "search": own_search(account),
    }


@transaction.atomic
def edit_details(user: User, data: dict[str, Any]) -> dict[str, Any]:
    """Change what the person told us at sign-up. A form opened before a newer change is refused."""
    account = Account.objects.select_for_update().get(pk=account_of(user).pk)
    if account.version != data["version"]:
        raise ApiProblem(409, "VERSION_CONFLICT", currentVersion=account.version)
    _set_profile(account, data)
    account.language = data["language"]
    account.version += 1
    account.save()
    events.publish(events.ACCOUNT_CHANGED, account.public_id)
    return details(user)


def save_preferences(user: User, data: dict[str, Any]) -> None:
    """What a renter is looking for (packages/contracts PreferencesInput)."""
    Preferences.objects.update_or_create(
        account=account_of(user),
        defaults={
            "categories": data["categories"],
            "areas": data["areas"],
            "max_budget": data["maxBudget"],
            "move_in": data["moveIn"] or "",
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
    # Whether there is a number to show at all; the number itself never leaves with these facts.
    has_phone: bool


def listers(ids: set[str]) -> dict[str, Lister]:
    rows = Account.objects.select_related("user").filter(public_id__in=ids)
    return {row.public_id: person for row in rows if (person := _public_person(row))}


def lister(public_id: str) -> Lister | None:
    """Public facts about a lister, or None when their places must not be shown (no name yet,
    suspended or deleted)."""
    account = Account.objects.select_related("user").filter(public_id=public_id).first()
    return _public_person(account)


def _public_person(account: Account | None) -> Lister | None:
    if account is None or not account.first_name or not account.user.is_active:
        return None
    return Lister(
        first_name_bn=account.first_name_bn or account.first_name,
        first_name_en=account.first_name,
        avatar_path=account.avatar_path or None,
        since_year=account.created_at.year,
        replies_within_hours=account.replies_within_hours,
        has_phone=bool(account.phone),
    )


def first_names(public_ids: list[str]) -> dict[str, dict[str, str]]:
    """First names to show in public, in both languages. People without one or suspended are left
    out."""
    found = Account.objects.filter(public_id__in=public_ids, user__is_active=True)
    return {
        account.public_id: {
            "bn": account.first_name_bn or account.first_name,
            "en": account.first_name,
        }
        for account in found.exclude(first_name="")
    }


def joined_per_day(since: datetime) -> dict[date, int]:
    return per_day(Account.objects.all(), "created_at", since)


def people_count() -> int:
    return Account.objects.filter(user__is_active=True).count()


def expire_reply_times(current: set[str]) -> None:
    for account in Account.objects.filter(replies_within_hours__isnull=False).exclude(
        public_id__in=current
    ):
        set_reply_time(account.public_id, None)


def set_reply_time(public_id: str, hours: int | None) -> None:
    """The lister's measured reply time (messaging works it out); None when not known yet."""
    changed = (
        Account.objects.filter(public_id=public_id)
        .exclude(replies_within_hours=hours)
        .update(replies_within_hours=hours)
    )
    if changed:
        events.publish(events.ACCOUNT_CHANGED, public_id)


@dataclass(frozen=True)
class Contact:
    """Where to send someone their own alerts. Never shown to anyone else."""

    phone: str | None
    email: str | None
    lang: Lang


def contacts(ids: set[str]) -> dict[str, Contact]:
    return {
        row.public_id: Contact(
            phone=row.phone,
            email=row.user.email or None,
            lang="bn" if row.language == "bn" else "en",
        )
        for row in Account.objects.filter(public_id__in=ids, user__is_active=True).select_related(
            "user"
        )
    }


def contact(public_id: str) -> Contact | None:
    account = Account.objects.select_related("user").filter(public_id=public_id).first()
    if account is None:
        return None
    lang: Lang = "bn" if account.language == "bn" else "en"
    return Contact(phone=account.phone, email=account.user.email or None, lang=lang)


@dataclass(frozen=True)
class SamplePerson:
    """A synthetic person for seed_sample. Every field is filled, as a real profile would be."""

    public_id: str
    first_name: str
    first_name_bn: str
    last_name: str
    email: str
    gender: str
    intent: str
    language: str = "bn"
    occupation: str = ""
    institution: str = ""
    phone: str | None = None
    password: str | None = None
    replies_within_hours: int | None = None
    # "Reviewer" or "Support" (roles.py), or "admin" for a superuser. Development only.
    role: str = ""


def ensure_sample_account(person: SamplePerson, now: datetime) -> str:
    """Create or update a synthetic account for sample data (seed_sample)."""
    account = Account.objects.select_related("user").filter(public_id=person.public_id).first()
    if account is None:
        user = User.objects.create_user(username=person.public_id, email=person.email)
        account = Account(user=user, public_id=person.public_id)
    user = account.user
    user.email = person.email
    user.first_name = person.first_name
    user.last_name = person.last_name
    user.is_active = True
    user.is_staff = bool(person.role)
    user.is_superuser = person.role == "admin"
    if person.password:
        user.set_password(person.password)
    else:
        user.set_unusable_password()
    user.save()
    if person.role and person.role != "admin":
        user.groups.set([Group.objects.get(name=person.role)])
    account.phone = person.phone
    account.first_name = person.first_name
    account.first_name_bn = person.first_name_bn
    account.last_name = person.last_name
    account.gender = person.gender
    account.intent = person.intent
    account.occupation = person.occupation
    account.institution = person.institution
    account.language = person.language
    account.profile_complete = True
    account.terms_accepted_at = account.terms_accepted_at or now
    account.replies_within_hours = person.replies_within_hours
    account.save()
    events.publish(events.ACCOUNT_CHANGED, account.public_id)
    return account.public_id


def ensure_sample_preferences(public_id: str, data: dict[str, Any]) -> None:
    """Sample sign-up answers, in the shape of packages/contracts PreferencesInput."""
    save_preferences(Account.objects.get(public_id=public_id).user, data)
