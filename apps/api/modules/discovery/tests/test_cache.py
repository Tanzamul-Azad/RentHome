from typing import Any

import pytest

from conftest import Api, MakeListing

pytestmark = pytest.mark.django_db


@pytest.fixture
def shared_cache(settings: Any) -> None:
    settings.CACHES = {"default": {"BACKEND": "django.core.cache.backends.locmem.LocMemCache"}}


def test_search_answers_are_cached_until_a_listing_changes(
    api: Api, make_listing: MakeListing, shared_cache: None, django_capture_on_commit_callbacks: Any
) -> None:
    with django_capture_on_commit_callbacks(execute=True):
        make_listing()
    first = api.get("/v1/listings")
    assert first.json()["total"] == 1
    assert first["Cache-Control"].startswith("public, max-age=")

    with django_capture_on_commit_callbacks(execute=True):
        make_listing()
    assert api.get("/v1/listings").json()["total"] == 2
