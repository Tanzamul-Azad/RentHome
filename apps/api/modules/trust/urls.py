from django.urls import path

from .console_views import (
    DirectoryView,
    StaffAnswerView,
    StaffQuestionsView,
    TakeDownView,
)
from .views import (
    AdvertisingProposalView,
    QuestionView,
    ReportView,
    StaffDecisionView,
    StaffPlaceCheckView,
    StaffPlaceDecisionView,
    StaffPlacePhotoView,
    StaffPlaceSearchView,
    StaffPlacesView,
    StaffReportsView,
)

PLACE = "staff/places/<slug:public_id>"

urlpatterns = [
    path("advertising-proposals", AdvertisingProposalView.as_view(), name="advertising-proposals"),
    path("questions", QuestionView.as_view(), name="questions"),
    path("reports", ReportView.as_view(), name="reports"),
    path("staff/reports", StaffReportsView.as_view(), name="staff-reports"),
    path(
        "staff/reports/<str:reference>/decision",
        StaffDecisionView.as_view(),
        name="staff-report-decision",
    ),
    path("staff/questions", StaffQuestionsView.as_view(), name="staff-questions"),
    path("staff/questions/<str:reference>/answer", StaffAnswerView.as_view(), name="staff-answer"),
    path("staff/directory", DirectoryView.as_view(), name="staff-directory"),
    path(f"{PLACE}/take-down", TakeDownView.as_view(), name="staff-place-take-down"),
    path("staff/places", StaffPlacesView.as_view(), name="staff-places"),
    path("staff/place-search", StaffPlaceSearchView.as_view(), name="staff-place-search"),
    path(f"{PLACE}/decision", StaffPlaceDecisionView.as_view(), name="staff-place-decision"),
    path(f"{PLACE}/checks", StaffPlaceCheckView.as_view(), name="staff-place-checks"),
    path(f"{PLACE}/photos", StaffPlacePhotoView.as_view(), name="staff-place-photos"),
]
