"""Cleaning and fingerprinting uploaded photos, without an imaging package.

Phones write the place's exact GPS position, the time and the device into a photo. `clean` keeps
only what a browser needs to draw the picture, so none of that is ever stored. The pixels are not
touched: listing photos stay exactly as taken.
"""

import tempfile
from dataclasses import dataclass
from itertools import pairwise

from django.contrib.gis.gdal import GDALException, GDALRaster

MAX_BYTES = 5 * 1024 * 1024
MIN_SIDE = 480
MAX_SIDE = 4096

_START_OF_IMAGE, _END_OF_IMAGE = b"\xff\xd8", b"\xff\xd9"
_START_OF_SCAN = 0xDA
# Frame headers (SOF0-SOF15) hold the size; C4, C8 and CC are other tables in the same range.
_FRAMES = set(range(0xC0, 0xD0)) - {0xC4, 0xC8, 0xCC}
_JFIF, _COLOUR_PROFILE, _ADOBE, _COMMENT = 0xE0, 0xE2, 0xEE, 0xFE


class PhotoError(ValueError):
    """The bytes are not a complete JPEG photo of a usable size."""


@dataclass(frozen=True)
class CleanPhoto:
    data: bytes
    fingerprint: int


def _keep(marker: int, segment: bytes) -> bool:
    """Drop comments and application data (EXIF, GPS, XMP, embedded previews), except the
    markers that say how to read the colours."""
    if marker == _COMMENT:
        return False
    if 0xE0 <= marker <= 0xEF:
        return marker in (_JFIF, _ADOBE) or (
            marker == _COLOUR_PROFILE and segment[4:].startswith(b"ICC_PROFILE\x00")
        )
    return True


def _scan_end(data: bytes, start: int) -> int:
    """Where the compressed pixels end: at the first real marker (not a stuffed or restart one)."""
    at = start
    while True:
        at = data.find(b"\xff", at)
        if at < 0 or at + 1 >= len(data):
            raise PhotoError("truncated")
        following = data[at + 1]
        if following == 0x00 or 0xD0 <= following <= 0xD7:
            at += 2
        elif following == 0xFF:
            at += 1
        else:
            return at


def strip_metadata(data: bytes) -> tuple[bytes, int, int]:
    """The same picture without its metadata, and its width and height. Anything after the end of
    the image (a motion-photo video, a second picture with its own GPS) is dropped too."""
    if not data.startswith(_START_OF_IMAGE):
        raise PhotoError("not a JPEG")
    out = bytearray(_START_OF_IMAGE)
    width = height = 0
    at = 2
    while True:
        if at + 4 > len(data):
            if data[at : at + 2] == _END_OF_IMAGE:
                break
            raise PhotoError("truncated")
        if data[at] != 0xFF:
            raise PhotoError("damaged")
        marker = data[at + 1]
        if marker == 0xFF:  # padding before a marker
            at += 1
            continue
        if marker == _END_OF_IMAGE[1]:
            break
        end = at + 2 + int.from_bytes(data[at + 2 : at + 4])
        if marker < 0xC0 or 0xD0 <= marker <= 0xD8 or end < at + 4 or end > len(data):
            raise PhotoError("damaged")
        segment = data[at:end]
        if marker in _FRAMES:
            height, width = int.from_bytes(segment[5:7]), int.from_bytes(segment[7:9])
        if _keep(marker, segment):
            out += segment
        at = end
        if marker == _START_OF_SCAN:
            at = _scan_end(data, end)
            out += data[end:at]
    if not width or not height:
        raise PhotoError("no picture")
    return bytes(out + _END_OF_IMAGE), width, height


def _fingerprint(data: bytes) -> int:
    """A 64-bit difference hash: resized, recompressed or brightened copies of a photo differ in
    only a few bits, other photos in about half. Decoding also proves the picture opens."""
    # Closed before GDAL reads it: Windows lets only one of them hold it open.
    with tempfile.NamedTemporaryFile(suffix=".jpg", delete_on_close=False) as file:
        file.write(data)
        file.close()
        try:
            pixels = list(GDALRaster(file.name).bands[0].data(shape=(72, 64)))
        except (GDALException, IndexError) as error:
            raise PhotoError("does not open") from error
    bits = 0
    for top in range(0, 64, 8):
        cells = [
            sum(sum(pixels[(top + dy) * 72 + left : (top + dy) * 72 + left + 8]) for dy in range(8))
            for left in range(0, 72, 8)
        ]
        for left_cell, right_cell in pairwise(cells):
            bits = bits << 1 | (left_cell > right_cell)
    # Stored in a signed 64-bit column.
    return bits - (1 << 64) if bits >= 1 << 63 else bits


def clean(data: bytes) -> CleanPhoto:
    if len(data) > MAX_BYTES:
        raise PhotoError("too large")
    stripped, width, height = strip_metadata(data)
    if min(width, height) < MIN_SIDE or max(width, height) > MAX_SIDE:
        raise PhotoError("wrong size")
    return CleanPhoto(data=stripped, fingerprint=_fingerprint(stripped))
