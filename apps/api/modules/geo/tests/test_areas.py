import re
from pathlib import Path

import pytest
from django.conf import settings
from django.test import Client

from modules.geo import services

pytestmark = pytest.mark.django_db
CONTRACTS = Path(settings.BASE_DIR).parents[1] / "packages/contracts/src"


def test_lists_dhakas_areas_with_approximate_block_centres(client: Client) -> None:
    response = client.get("/v1/areas")
    assert response.status_code == 200
    areas = {area["id"]: area for area in response.json()}
    assert {"dhanmondi", "mirpur", "uttara", "bashundhara", "rampura", "old-dhaka"} <= set(areas)
    rampura = areas["rampura"]
    assert rampura["name"] == {"bn": "রামপুরা", "en": "Rampura"}
    assert [block["id"] for block in rampura["blocks"]] == ["east-rampura", "ulon", "west-rampura"]
    assert rampura["blocks"][0]["center"] == [90.4232, 23.7618]
    assert "public" in response["Cache-Control"]


def test_each_area_says_how_far_the_landmarks_are(client: Client) -> None:
    areas = {area["id"]: area["minutes"] for area in client.get("/v1/areas").json()}
    assert areas["bashundhara"]["nsu"] < areas["dhanmondi"]["nsu"]
    assert areas["dhanmondi"]["du"] < areas["uttara"]["du"]
    assert next(iter(areas["mirpur"])) == "mirpur10"


@pytest.mark.skipif(not CONTRACTS.exists(), reason="The web packages are not in this image")
def test_the_web_app_has_the_same_places() -> None:
    table = (CONTRACTS / "areas.ts").read_text(encoding="utf-8")
    row = re.compile(
        r"'?([a-z0-9-]+)'?: \[\s*'([a-z-]+)',\s*'([^']+)',\s*'([^']+)',\s*\[([\d.]+), ([\d.]+)\]"
    )
    web = {
        (slug, area, bn, en, float(lng), float(lat))
        for slug, area, bn, en, lng, lat in row.findall(table)
    }
    api = {
        (b.slug, b.area, b.name_bn, b.name_en, b.lng, b.lat)
        for area in services.areas()
        for b in area.blocks
    }
    assert web == api
    marks = re.findall(
        r"(\w+): \[([\d.]+), ([\d.]+)\]",
        (CONTRACTS / "landmarks.ts").read_text(encoding="utf-8"),
    )
    assert [(slug, float(lng), float(lat)) for slug, lng, lat in marks] == [
        (mark.slug, mark.lng, mark.lat) for mark in services.LANDMARKS
    ]
