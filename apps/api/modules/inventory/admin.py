from django.contrib.gis import admin
from django.db.models import QuerySet
from django.forms import ModelForm
from django.http import HttpRequest

from . import services
from .models import Commute, Listing, Photo, ReviewDecision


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
    # Review decisions are made at the review desk (/admin on the web), which records who and why.
    readonly_fields = [
        "public_id",
        "declared_at",
        "category",
        "lister",
        "block",
        "lister_kind",
        "floor",
        "floors",
        "size_sqft",
        "review",
        "submitted_at",
        "version",
        "created_at",
        "updated_at",
    ]
    inlines = [CommuteInline]

    def save_model(
        self, request: HttpRequest, obj: Listing, form: ModelForm[Listing], change: bool
    ) -> None:
        # A staff edit is a new version too, so a lister's change from an older one gets 409.
        if change:
            obj.version += 1
        super().save_model(request, obj, form, change)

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


@admin.register(ReviewDecision)
class ReviewDecisionAdmin(admin.ModelAdmin[ReviewDecision]):
    """The audit trail: read only for everyone, admins included."""

    list_display = ["decided_at", "listing", "decision", "reason", "reviewer"]
    list_filter = ["decision", "reason"]
    search_fields = ["listing", "reviewer"]

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def has_change_permission(
        self, request: HttpRequest, obj: ReviewDecision | None = None
    ) -> bool:
        return False

    def has_delete_permission(
        self, request: HttpRequest, obj: ReviewDecision | None = None
    ) -> bool:
        return False
