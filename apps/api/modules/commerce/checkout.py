"""Hosted payment adapter. Only authenticated provider responses can settle a fee."""

import json
from datetime import date, datetime
from typing import Any
from urllib.parse import urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener

from django.conf import settings
from django.core.exceptions import ImproperlyConfigured
from django.db import transaction
from django.utils import timezone

from common import events
from common.problems import ApiProblem
from modules.audit import services as audit

from .models import Entry, Fee, Method


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args: Any, **kwargs: Any) -> None:
        return None


def _https(url: str) -> bool:
    try:
        parts = urlsplit(url)
        return bool(
            parts.scheme == "https"
            and parts.hostname
            and not (parts.username or parts.password or parts.fragment or "\\" in url)
            and all(ord(c) > 32 for c in url)
        )
    except ValueError:
        return False


def start_date() -> date | None:
    if settings.SITE_STAGE != "live" or not settings.CHECKOUT_START:
        return None
    try:
        start = date.fromisoformat(settings.CHECKOUT_START)
    except ValueError as exc:
        raise ImproperlyConfigured("CHECKOUT_START must be an ISO date") from exc
    origin = settings.CHECKOUT_ORIGIN
    if not (
        settings.CHECKOUT_TOKEN
        and _https(settings.CHECKOUT_URL)
        and _https(origin)
        and origin == "https://" + urlsplit(origin).netloc
    ):
        raise ImproperlyConfigured("Incomplete checkout configuration")
    return start


def require_fee(listing: str, payer: str, created: datetime) -> None:
    start = start_date()
    if start and timezone.localdate(created) >= start:
        Fee.objects.get_or_create(listing=listing, defaults={"payer": payer})


def cleared(listing: str) -> bool:
    return not Fee.objects.filter(listing=listing).exclude(state="paid").exists()


def fees(account: str) -> dict[str, dict[str, Any]]:
    return {
        fee.listing: {
            "state": fee.state,
            "amount": fee.amount,
            "reference": str(fee.pk),
            "receipt": fee.receipt.reference if fee.receipt else None,
            "enabled": bool(start_date()),
        }
        for fee in Fee.objects.filter(payer=account).select_related("receipt")
    }


def _request(fee: Fee, action: str) -> dict[str, Any]:
    if not start_date():
        raise ApiProblem(503, "CHECKOUT_DISABLED")
    data = {"action": action, "reference": str(fee.pk), "currency": "BDT", "amount": fee.amount}
    headers = {
        "Authorization": "Bearer " + settings.CHECKOUT_TOKEN,
        "Content-Type": "application/json",
    }
    if action == "start":
        headers["Idempotency-Key"] = str(fee.pk)
    req = Request(settings.CHECKOUT_URL, data=json.dumps(data).encode(), headers=headers)  # noqa: S310
    try:
        with build_opener(NoRedirect).open(req, timeout=5) as response:
            raw = response.read(16385)
            if len(raw) > 16384:
                raise ValueError
            result = json.loads(raw)
            if not isinstance(result, dict) or not 200 <= response.status < 300:
                raise ValueError
            if any(result.get(key) != data[key] for key in ("reference", "currency", "amount")):
                raise ValueError
            return result
    except (OSError, ValueError):
        raise ApiProblem(502, "CHECKOUT_UNAVAILABLE") from None


def process(listing: str, account: str, action: str) -> str | None:
    fee = Fee.objects.filter(listing=listing, payer=account).first()
    if not fee:
        raise ApiProblem(404, "NOT_FOUND")
    if not start_date():
        raise ApiProblem(503, "CHECKOUT_DISABLED")
    if action == "start":
        from modules.inventory import services as inventory

        if fee.state not in ("due", "pending") or not inventory.payable(listing, account):
            raise ApiProblem(409, "NOT_PAYABLE")
        # Persist the reference before network I/O so a timeout can always be reconciled.
        if not Fee.objects.filter(pk=fee.pk, state__in=["pending", "due"]).update(state="pending"):
            raise ApiProblem(409, "NOT_PAYABLE")
        data = _request(fee, "start")
        url = data.get("url")
        if (
            not isinstance(url, str)
            or not _https(url)
            or urlsplit(url).netloc != urlsplit(settings.CHECKOUT_ORIGIN).netloc
        ):
            raise ApiProblem(502, "CHECKOUT_UNAVAILABLE")
        return url
    if fee.state in ("pending", "paid"):
        _settle(fee, _request(fee, "status"))
    return None


@transaction.atomic
def _settle(fee: Fee, data: dict[str, Any]) -> None:
    from . import services

    fee = Fee.objects.select_for_update().get(pk=fee.pk)
    if fee.state == "refunded":
        return
    state = data.get("status")
    now = timezone.now()
    if state == "pending" and fee.state == "pending":
        fee.checked_at = now
        fee.save(update_fields=["checked_at"])
        return
    txn = data.get("settlement")
    method = data.get("method")
    if (
        state not in ("paid", "refunded")
        or method not in (Method.BKASH, Method.NAGAD, Method.CARD, Method.BANK)
        or not isinstance(txn, str)
        or not 1 <= len(txn) <= 96
        or not txn.strip()
        or (fee.receipt and fee.receipt.method != method)
        or (fee.settlement and fee.settlement != txn)
        or Fee.objects.filter(settlement=txn).exclude(pk=fee.pk).exists()
    ):
        raise ApiProblem(502, "CHECKOUT_UNAVAILABLE")
    if not fee.receipt:
        fee.settlement = txn
        fee.receipt = Entry.objects.create(
            kind="income",
            category="other",
            method=method,
            amount=fee.amount,
            note=f"Listing {fee.listing} / {fee.pk}",
            recorded_by="gateway",
            recorded_at=now,
            happened_on=timezone.localdate(),
        )
        audit.record("gateway", audit.Action.MONEY_RECORDED, fee.receipt.reference, fee.listing)
    if state == "refunded":
        services.reverse(fee.receipt.reference, "Provider refund", "gateway", now)
    changed = state != fee.state
    fee.state = state
    fee.checked_at = now
    fee.save()
    if changed:
        events.publish(events.LISTING_CHANGED, fee.listing)
