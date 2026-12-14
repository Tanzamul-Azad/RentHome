"""Who is asking (a coarse network and browser), the security log, and password lock-outs."""

import ipaddress
from dataclasses import dataclass
from datetime import datetime, timedelta

from django.conf import settings
from rest_framework.request import Request
from rest_framework.throttling import BaseThrottle

from .models import EventKind, SecurityEvent


@dataclass(frozen=True)
class Client:
    network: str
    user_agent: str


NO_CLIENT = Client(network="", user_agent="")


def _network(address: str) -> str:
    try:
        ip = ipaddress.ip_address(address.strip())
    except ValueError:
        return ""
    prefix = 24 if ip.version == 4 else 48
    return str(ipaddress.ip_network(f"{ip}/{prefix}", strict=False))


def client_of(request: Request) -> Client:
    """The caller's network prefix (trusting NUM_PROXIES forwarding hops) and browser."""
    address = BaseThrottle().get_ident(request)
    agent = request.headers.get("User-Agent", "")[:160]
    return Client(network=_network(address), user_agent=agent)


def record(
    kind: EventKind, account: str, now: datetime, client: Client = NO_CLIENT, **extra: str
) -> None:
    SecurityEvent.objects.create(
        account=account,
        kind=kind,
        method=extra.get("method", ""),
        by=extra.get("by", ""),
        network=client.network,
        user_agent=client.user_agent,
        at=now,
    )


def password_lock(account: str, now: datetime) -> timedelta | None:
    """How long until this account may try a password again, if it is locked."""
    window = timedelta(seconds=settings.AUTH_PASSWORD_WINDOW)
    failures = list(
        SecurityEvent.objects.filter(
            account=account, kind=EventKind.SIGN_IN_FAILED, at__gt=now - window
        ).values_list("at", flat=True)[: settings.AUTH_PASSWORD_FAILURES]
    )
    if len(failures) < settings.AUTH_PASSWORD_FAILURES:
        return None
    return failures[-1] + window - now


def purge(now: datetime) -> int:
    return SecurityEvent.objects.filter(at__lt=now - timedelta(days=180)).delete()[0]
