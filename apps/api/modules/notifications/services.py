"""The notifications module's public interface: send one SMS or email in bn or en.

SMS goes through the backend named by `SMS_BACKEND`:
- "console" (development) writes the message to the API log;
- "https" requires explicit opt-in, a gateway URL and a bearer token;
- "disabled" (the default until a gateway is chosen) refuses with 503 SMS_UNAVAILABLE.
Email goes through Django's mail backend (`EMAIL_URL`).

Sending is a background job (tasks.py) queued when the caller's transaction commits; a gateway
that is down is retried there with back-off instead of failing the person's request.
"""

import json
import logging
from datetime import datetime, timedelta
from typing import Any
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener
from uuid import uuid4

from celery import current_task
from django.conf import settings
from django.core.mail import EmailMessage

from common.jobs import run_later
from common.problems import ApiProblem

from .models import Channel, Delivery

logger = logging.getLogger(__name__)


def mask(to: str) -> str:
    """017•••••678 for a number, r•••@example.com for an email."""
    if "@" in to:
        name, _, domain = to.partition("@")
        return f"{name[:1]}•••@{domain}"
    return f"{to[:3]}•••••{to[-3:]}"


def sms_available() -> bool:
    if settings.SMS_BACKEND == "console":
        return bool(settings.ALLOW_CONSOLE_SMS and settings.SITE_STAGE != "live")
    if settings.SMS_BACKEND != "https" or not settings.SMS_SEND_ENABLED or not settings.SMS_TOKEN:
        return False
    try:
        url = urlsplit(settings.SMS_URL)
        return bool(
            url.scheme == "https"
            and url.hostname
            and not (url.username or url.password or url.fragment)
        )
    except ValueError:
        return False


class _NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args: Any, **kwargs: Any) -> None:
        return None


def email_available() -> bool:
    """Whether emails reach people. The console backend only prints them, which is enough while
    developing."""
    return bool(
        settings.DEBUG
        or str(settings.EMAIL_BACKEND).endswith(("smtp.EmailBackend", "locmem.EmailBackend"))
    )


def send_sms(to: str, text: str, template: str) -> None:
    if not sms_available():
        raise ApiProblem(503, "SMS_UNAVAILABLE")
    from . import tasks

    run_later(tasks.deliver_sms, to, text, template)


def send_email(
    to: str, subject: str, text: str, template: str, *, reply_to: str | None = None
) -> None:
    from . import tasks

    if reply_to:
        run_later(tasks.deliver_email, to, subject, text, template, reply_to)
    else:
        run_later(tasks.deliver_email, to, subject, text, template)


def deliver_sms(to: str, text: str, template: str) -> None:
    """Hand one SMS to the gateway. Called by the background job."""
    if not sms_available():
        raise ApiProblem(503, "SMS_UNAVAILABLE")
    if settings.SMS_BACKEND == "console":
        logger.info("SMS to %s: %s", to, text)
    else:
        job = current_task.request.id if current_task else None
        request = Request(  # noqa: S310 (HTTPS checked above)
            settings.SMS_URL,
            data=json.dumps({"to": to, "text": text, "template": template}).encode(),
            headers={
                "Content-Type": "application/json",
                "Authorization": "Bearer " + settings.SMS_TOKEN,
                "Idempotency-Key": job or str(uuid4()),
            },
        )
        try:
            with build_opener(_NoRedirect).open(request, timeout=5) as result:
                if not 200 <= result.status < 300:
                    raise OSError
        except OSError:
            raise OSError("SMS gateway unavailable") from None
    Delivery.objects.create(channel=Channel.SMS, to_masked=mask(to), template=template)


def deliver_email(
    to: str, subject: str, text: str, template: str, reply_to: str | None = None
) -> None:
    """Hand one email to the mail server. Called by the background job."""
    message = EmailMessage(subject, text, to=[to], reply_to=[reply_to] if reply_to else [])
    if not email_available() or message.send() != 1:
        raise OSError("Email unavailable")
    Delivery.objects.create(channel=Channel.EMAIL, to_masked=mask(to), template=template)


def purge_log(now: datetime) -> int:
    """The log of sent messages is kept 180 days, as the privacy policy says."""
    return Delivery.objects.filter(sent_at__lt=now - timedelta(days=180)).delete()[0]
