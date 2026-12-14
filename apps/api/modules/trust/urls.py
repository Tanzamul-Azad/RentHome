from django.urls import path

from .views import ReportView, StaffDecisionView, StaffReportsView

urlpatterns = [
    path("reports", ReportView.as_view(), name="reports"),
    path("staff/reports", StaffReportsView.as_view(), name="staff-reports"),
    path(
        "staff/reports/<str:reference>/decision",
        StaffDecisionView.as_view(),
        name="staff-report-decision",
    ),
]
