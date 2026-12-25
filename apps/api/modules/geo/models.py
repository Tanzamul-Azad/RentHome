from django.contrib.gis.db import models


class Area(models.Model):
    """A neighbourhood people search by, such as Rampura."""

    slug = models.SlugField(primary_key=True, max_length=40)
    name_bn = models.CharField(max_length=80)
    name_en = models.CharField(max_length=80)

    class Meta:
        ordering = ["slug"]

    def __str__(self) -> str:
        return self.name_en


class Block(models.Model):
    """Part of an area. Its centre is the most precise location the public ever sees."""

    slug = models.SlugField(primary_key=True, max_length=40)
    area = models.ForeignKey(Area, on_delete=models.PROTECT, related_name="blocks")
    name_bn = models.CharField(max_length=80)
    name_en = models.CharField(max_length=80)
    center = models.PointField(srid=4326)

    class Meta:
        ordering = ["area_id", "slug"]

    def __str__(self) -> str:
        return self.name_en
