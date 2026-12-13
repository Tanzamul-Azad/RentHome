"""The pilot areas and their blocks (packages/contracts src/areas.ts). Block centres are approximate."""

from django.contrib.gis.geos import Point
from django.db import migrations
from django.db.backends.base.schema import BaseDatabaseSchemaEditor
from django.db.migrations.state import StateApps

AREAS = [
    ("rampura", "রামপুরা", "Rampura"),
    ("banasree", "বনশ্রী", "Banasree"),
    ("aftabnagar", "আফতাবনগর", "Aftabnagar"),
]

BLOCKS = [
    ("east-rampura", "rampura", "পূর্ব রামপুরা", "East Rampura", 90.4232, 23.7618),
    ("west-rampura", "rampura", "পশ্চিম রামপুরা", "West Rampura", 90.4168, 23.7642),
    ("ulon", "rampura", "উলন", "Ulon", 90.4262, 23.7676),
    ("banasree-c", "banasree", "বনশ্রী ব্লক সি", "Banasree Block C", 90.434, 23.7622),
    ("banasree-f", "banasree", "বনশ্রী ব্লক এফ", "Banasree Block F", 90.4398, 23.759),
    ("aftabnagar", "aftabnagar", "আফতাবনগর", "Aftabnagar", 90.444, 23.769),
]


def add(apps: StateApps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    area_model = apps.get_model("geo", "Area")
    block_model = apps.get_model("geo", "Block")
    for slug, name_bn, name_en in AREAS:
        area_model.objects.update_or_create(
            slug=slug, defaults={"name_bn": name_bn, "name_en": name_en}
        )
    for slug, area, name_bn, name_en, lng, lat in BLOCKS:
        block_model.objects.update_or_create(
            slug=slug,
            defaults={
                "area_id": area,
                "name_bn": name_bn,
                "name_en": name_en,
                "center": Point(lng, lat, srid=4326),
            },
        )


def remove(apps: StateApps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    apps.get_model("geo", "Block").objects.filter(slug__in=[b[0] for b in BLOCKS]).delete()
    apps.get_model("geo", "Area").objects.filter(slug__in=[a[0] for a in AREAS]).delete()


class Migration(migrations.Migration):
    dependencies = [("geo", "0001_initial")]
    operations = [migrations.RunPython(add, remove)]
