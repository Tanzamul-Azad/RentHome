"""The second step at sign-in for staff: a six-digit code from an authenticator app
(TOTP, RFC 6238).

The shared secret is derived from the server's SECRET_KEY and a random salt, and only the salt is
stored, so a copy of the database is not enough to make a code. A new SECRET_KEY therefore asks
every member of staff to set their app up again (`manage.py reset_second_step <email>`).
"""

import base64
import hmac
import secrets
from datetime import datetime
from typing import Any
from urllib.parse import quote, urlencode

from django.conf import settings
from django.contrib.auth.models import User
from django.db import transaction

from common.problems import ApiProblem
from modules.audit import services as audit

from . import security
from .models import Account, SecondStep
from .security import Client

_ISSUER = "Find Space"
_PERIOD = 30
_DIGITS = 6
_METHOD = "app"


def _secret(step: SecondStep) -> bytes:
    text = f"second-step:{step.account.public_id}:{step.salt}"
    return hmac.digest(settings.SECRET_KEY.encode(), text.encode(), "sha256")[:20]


def code_at(secret: bytes, counter: int) -> str:
    """The code an authenticator app shows during one period."""
    digest = hmac.digest(secret, counter.to_bytes(8, "big"), "sha1")
    offset = digest[-1] & 0x0F
    number = int.from_bytes(digest[offset : offset + 4], "big") & 0x7FFFFFFF
    return str(number % 10**_DIGITS).zfill(_DIGITS)


def counter_at(now: datetime) -> int:
    return int(now.timestamp()) // _PERIOD


def _step(account: Account) -> SecondStep:
    step, _ = SecondStep.objects.get_or_create(
        account=account, defaults={"salt": secrets.token_urlsafe(24)}
    )
    return step


def setup(user: User, passed: bool) -> dict[str, Any]:
    """What the console asks for: nothing, a code, or setting the app up first. The secret is
    shown only until the first correct code."""
    if passed:
        return {"passed": True, "ready": True, "key": None, "link": None}
    step = _step(user.account)
    if step.confirmed_at:
        return {"passed": False, "ready": True, "key": None, "link": None}
    key = base64.b32encode(_secret(step)).decode()
    label = quote(f"{_ISSUER}:{user.email or step.account.public_id}")
    query = urlencode({"secret": key, "issuer": _ISSUER}, quote_via=quote)
    link = f"otpauth://totp/{label}?{query}"
    return {"passed": False, "ready": False, "key": key, "link": link}


def _match(step: SecondStep, code: str, now: datetime) -> int | None:
    """The period the code belongs to: this one, or a neighbour for a clock that is a little off.
    A period that was used, or one before it, never works again."""
    current = counter_at(now)
    for counter in (current, current - 1, current + 1):
        fresh = counter > step.last_counter
        if fresh and hmac.compare_digest(code_at(_secret(step), counter), code):
            return counter
    return None


def verify(user: User, code: str, now: datetime, client: Client) -> None:
    """Accept a correct code once. Wrong codes lock the step like wrong passwords do."""
    account = user.account
    lock = security.failure_lock(account.public_id, _METHOD, now)
    if lock is not None:
        raise ApiProblem(429, "TOO_MANY_ATTEMPTS", retryAfter=int(lock.total_seconds()) + 1)
    _step(account)
    with transaction.atomic():
        step = SecondStep.objects.select_for_update().get(account=account)
        counter = _match(step, code, now)
        if counter is not None:
            step.last_counter = counter
            if step.confirmed_at is None:
                step.confirmed_at = now
                audit.record(account.public_id, audit.Action.SECOND_STEP_SET, account.public_id)
            step.save()
    if counter is None:
        security.record_failure(account.public_id, _METHOD, now, client)
        raise ApiProblem(400, "WRONG_CODE")


def reset(account: Account) -> bool:
    """Forget the app, for someone who lost their phone. The next sign-in sets a new one up."""
    found = SecondStep.objects.filter(account=account).delete()[0] > 0
    if found:
        audit.record("", audit.Action.SECOND_STEP_RESET, account.public_id)
    return found
