"""The notifications module's public interface: send one SMS or email in bn or en.

SMS goes through the backend named by `SMS_BACKEND`:
- "console" (development) writes the message to the API log;
- "disabled" (the default until a gateway is chosen) refuses with 503 SMS_UNAVAILABLE.
Email goes through Django's mail backend (`EMAIL_URL`).

Sending is a background job (tasks.py) queued when the caller's transaction commits; a gateway
that is down is retried there with back-off instead of failing the person's request.
"""

import logging

from django.conf import settings
from django.core.mail import send_mail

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
    return str(settings.SMS_BACKEND) != "disabled"


def send_sms(to: str, text: str, template: str) -> None:
    if not sms_available():
        raise ApiProblem(503, "SMS_UNAVAILABLE")
    from . import tasks

    run_later(tasks.deliver_sms, to, text, template)


def send_email(to: str, subject: str, text: str, template: str) -> None:
    from . import tasks

    run_later(tasks.deliver_email, to, subject, text, template)


def deliver_sms(to: str, text: str, template: str) -> None:
    """Hand one SMS to the gateway. Called by the background job."""
    backend = str(settings.SMS_BACKEND)
    if backend != "console":
        raise ApiProblem(503, "SMS_UNAVAILABLE")
    logger.info("SMS to %s: %s", to, text)
    Delivery.objects.create(channel=Channel.SMS, to_masked=mask(to), template=template)


def deliver_email(to: str, subject: str, text: str, template: str) -> None:
    """Hand one email to the mail server. Called by the background job."""
    send_mail(subject, text, None, [to])
    Delivery.objects.create(channel=Channel.EMAIL, to_masked=mask(to), template=template)
