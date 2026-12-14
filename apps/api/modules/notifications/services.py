"""The notifications module's public interface: send one SMS or email in bn or en.

SMS goes through the backend named by `SMS_BACKEND`:
- "console" (development) writes the message to the API log;
- "disabled" (the default until a gateway is chosen) refuses with 503 SMS_UNAVAILABLE.
Email goes through Django's mail backend (`EMAIL_URL`).
"""

import logging

from django.conf import settings
from django.core.mail import send_mail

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
    backend = str(settings.SMS_BACKEND)
    if backend == "console":
        logger.info("SMS to %s: %s", to, text)
    else:
        raise ApiProblem(503, "SMS_UNAVAILABLE")
    Delivery.objects.create(channel=Channel.SMS, to_masked=mask(to), template=template)


def send_email(to: str, subject: str, text: str, template: str) -> None:
    send_mail(subject, text, None, [to])
    Delivery.objects.create(channel=Channel.EMAIL, to_masked=mask(to), template=template)
