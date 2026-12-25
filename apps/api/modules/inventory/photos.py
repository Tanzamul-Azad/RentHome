"""A place's photos: adding, choosing the cover, removing, and finding reused ones."""

import secrets
from datetime import datetime, timedelta
from typing import Any

from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import transaction
from django.db.models import BigIntegerField, F, Func, IntegerField, Max
from django.utils import timezone

from common.problems import ApiProblem

from .jpeg import PhotoError, clean
from .models import Listing, Photo

FOLDER = "listings"
MAX_PHOTOS = 15
# Copies of one photo differ in 0-2 bits; different photos in about 32.
_SAME_PHOTO_BITS = 5
# A file without a photo row is kept this long, so an upload still being saved is never swept.
_ORPHAN_AFTER = timedelta(days=1)


class _BitCount(Func):
    template = "bit_count((%(expressions)s)::bit(64))"
    output_field = IntegerField()


def add(listing: Listing, data: bytes, kind: str) -> Photo:
    """Store one uploaded photo after the ones already there. Call with the listing locked."""
    if listing.photos.count() >= MAX_PHOTOS:
        raise ApiProblem(409, "PHOTO_LIMIT")
    try:
        photo = clean(data)
    except PhotoError as error:
        raise ApiProblem(422, "PHOTO_INVALID", detail=str(error)) from error
    if listing.photos.filter(fingerprint=photo.fingerprint).exists():
        raise ApiProblem(409, "PHOTO_DUPLICATE")
    name = default_storage.save(
        f"{FOLDER}/{secrets.token_urlsafe(16)}.jpg", ContentFile(photo.data)
    )
    last: int | None = listing.photos.aggregate(last=Max("position"))["last"]
    return Photo.objects.create(
        listing=listing,
        url=default_storage.url(name),
        kind=kind,
        fingerprint=photo.fingerprint,
        position=0 if last is None else last + 1,
    )


def _find(listing: Listing, photo_id: int) -> Photo:
    photo = listing.photos.filter(pk=photo_id).first()
    if photo is None:
        raise ApiProblem(404, "NOT_FOUND")
    return photo


def make_cover(listing: Listing, photo_id: int) -> None:
    """The first photo is the one search shows."""
    cover = _find(listing, photo_id)
    rest = [photo for photo in listing.photos.all() if photo.pk != cover.pk]
    for position, photo in enumerate([cover, *rest]):
        photo.position = position
        photo.save(update_fields=["position"])


def remove(listing: Listing, photo_id: int) -> None:
    photo = _find(listing, photo_id)
    url = photo.url
    photo.delete()
    transaction.on_commit(lambda: _delete_file(url))


def _name(url: str) -> str | None:
    """The stored file behind a photo's address, or None for a photo kept elsewhere."""
    prefix = default_storage.url(f"{FOLDER}/")
    return f"{FOLDER}/{url.removeprefix(prefix)}" if url.startswith(prefix) else None


def _delete_file(url: str) -> None:
    name = _name(url)
    if name:
        default_storage.delete(name)


def reused_in(listing: Listing) -> list[str]:
    """Other listings showing a photo that looks the same as one of this listing's. For staff to
    judge: flats in one building may honestly share a photo of the stairs."""
    found: set[str] = set()
    for photo in listing.photos.all():
        fingerprint = photo.fingerprint
        if fingerprint is None:
            continue
        same = (
            Photo.objects.exclude(listing=listing)
            .filter(fingerprint__isnull=False)
            .annotate(
                bits=_BitCount(F("fingerprint").bitxor(fingerprint), output_field=BigIntegerField())
            )
            .filter(bits__lte=_SAME_PHOTO_BITS)
        )
        found.update(same.values_list("listing__public_id", flat=True))
    return sorted(found)


def sweep(now: datetime | None = None) -> int:
    """Delete stored files no photo points to (a deleted listing, an upload that was rolled
    back). Returns how many were removed."""
    before = (now or timezone.now()) - _ORPHAN_AFTER
    if not default_storage.exists(FOLDER):
        return 0
    used = {_name(url) for url in Photo.objects.values_list("url", flat=True)}
    removed = 0
    for file in default_storage.listdir(FOLDER)[1]:
        name = f"{FOLDER}/{file}"
        if name not in used and default_storage.get_modified_time(name) < before:
            default_storage.delete(name)
            removed += 1
    return removed


def photo_json(photo: Photo) -> dict[str, Any]:
    return {"id": photo.pk, "url": photo.url, "kind": photo.kind}
