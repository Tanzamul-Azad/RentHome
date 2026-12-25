"""Photo uploads: the JPEG is the request body itself, and `?kind=` says what it shows."""

from collections.abc import Mapping, Sequence
from typing import IO, Any

from drf_spectacular.types import OpenApiTypes
from drf_spectacular.utils import OpenApiParameter
from rest_framework.parsers import BaseParser
from rest_framework.request import Request

from .problems import ApiProblem


class JpegParser(BaseParser):
    """A photo sent as the request body itself. Reads at most `limit` bytes plus one, so a larger
    upload is refused without being held in memory."""

    media_type = "image/jpeg"
    limit = 5 * 1024 * 1024

    # DRF hands whatever a parser returns to the view as request.data; its types expect a mapping.
    def parse(  # type: ignore[override]
        self,
        stream: IO[Any],
        media_type: str | None = None,
        parser_context: Mapping[str, Any] | None = None,
    ) -> bytes:
        data: bytes = stream.read(self.limit + 1)
        return data


def photo_upload(kinds: Sequence[str]) -> dict[str, Any]:
    """The `extend_schema` arguments for a view that takes a photo."""
    return {
        "parameters": [OpenApiParameter("kind", OpenApiTypes.STR, enum=list(kinds))],
        "request": {"image/jpeg": OpenApiTypes.BINARY},
    }


def read_photo(request: Request, kinds: Sequence[str]) -> tuple[bytes, str]:
    """The uploaded bytes and what they show: the first kind when not said."""
    kind = request.query_params.get("kind", kinds[0])
    if kind not in kinds:
        raise ApiProblem(400, "VALIDATION", errors=[{"field": "kind", "code": "invalid_choice"}])
    if not isinstance(request.data, bytes):
        raise ApiProblem(422, "PHOTO_INVALID")
    return request.data, kind
