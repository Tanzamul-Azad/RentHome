from typing import Any

import pytest
from django.core.management import CommandError, call_command
from django.test import Client

pytestmark = pytest.mark.django_db


def test_loads_the_sample_places_into_search(client: Client, settings: Any) -> None:
    settings.DEBUG = True
    call_command("seed_sample")
    call_command("seed_sample")  # running it again changes nothing
    data = client.get("/v1/listings").json()
    assert data["total"] == 105
    assert client.get("/v1/listings?max=7000").json()["hiddenByUnknown"] == 11


def test_refuses_to_run_in_production_by_accident(settings: Any) -> None:
    settings.DEBUG = False
    with pytest.raises(CommandError):
        call_command("seed_sample")
