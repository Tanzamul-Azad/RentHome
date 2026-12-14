from django.contrib.gis import admin
from django.db.models import QuerySet
from django.forms import ModelForm
from django.http import HttpRequest

from . import services
from .models import Commute, Listing, Photo


class PhotoInline(admin.TabularInline[Photo, Listing]):
    model = Photo
    extra = 0


class CommuteInline(admin.TabularInline[Commute, Listing]):
    model = Commute
    extra = 0


@admin.register(Listing)
class ListingAdmin(admin.GISModelAdmin):
    list_display = [
        "public_id",
        "category",
        "block",
        "rent",
        "review",
        "availability",
        "confirmed_at",
    ]
    list_filter = ["review", "availability", "category"]
    search_fields = ["public_id", "block", "lister"]
    readonly_fields = ["version", "created_at", "updated_at"]
    inlines = [PhotoInline, CommuteInline]

    def save_related(
        self, request: HttpRequest, form: ModelForm[Listing], formsets: list[object], change: bool
    ) -> None:
        # Runs after the listing and its photos are saved, so search sees the final state.
        super().save_related(request, form, formsets, change)
        services.listing_changed(form.instance.public_id)

    def delete_model(self, request: HttpRequest, obj: Listing) -> None:
        public_id = obj.public_id
        super().delete_model(request, obj)
        services.listing_changed(public_id)

    def delete_queryset(self, request: HttpRequest, queryset: QuerySet[Listing]) -> None:
        public_ids = list(queryset.values_list("public_id", flat=True))
        super().delete_queryset(request, queryset)
        for public_id in public_ids:
            services.listing_changed(public_id)
