from django.contrib import admin

from .models import PilotSample


@admin.register(PilotSample)
class PilotSampleAdmin(admin.ModelAdmin[PilotSample]):
    list_display = ["week_ending", "rechecked", "replies_reviewed", "active_units", "joined"]
