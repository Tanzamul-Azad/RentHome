from django.contrib.gis import admin

from .models import Area, Block


@admin.register(Area)
class AreaAdmin(admin.ModelAdmin[Area]):
    list_display = ["slug", "name_en", "name_bn"]


@admin.register(Block)
class BlockAdmin(admin.GISModelAdmin):
    list_display = ["slug", "area", "name_en", "name_bn"]
    list_filter = ["area"]
