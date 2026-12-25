"""The language of the page a request came from."""

from typing import Literal

from rest_framework.request import Request


def request_lang(request: Request) -> Literal["bn", "en"]:
    return "bn" if request.headers.get("Accept-Language", "").startswith("bn") else "en"
