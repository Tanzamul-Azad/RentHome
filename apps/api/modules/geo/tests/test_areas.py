import pytest
from django.test import Client

pytestmark = pytest.mark.django_db


def test_lists_the_pilot_areas_with_approximate_block_centres(client: Client) -> None:
    response = client.get("/v1/areas")
    assert response.status_code == 200
    areas = {area["id"]: area for area in response.json()}
    assert set(areas) == {"rampura", "banasree", "aftabnagar"}
    rampura = areas["rampura"]
    assert rampura["name"] == {"bn": "রামপুরা", "en": "Rampura"}
    assert [block["id"] for block in rampura["blocks"]] == ["east-rampura", "ulon", "west-rampura"]
    assert rampura["blocks"][0]["center"] == [90.4232, 23.7618]
    assert "public" in response["Cache-Control"]
