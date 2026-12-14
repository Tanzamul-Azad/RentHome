from django.conf import settings
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView

from common.health import HealthView

urlpatterns = [
    path("v1/health", HealthView.as_view(), name="health"),
    path("v1/", include("modules.identity.urls")),
    path("v1/", include("modules.geo.urls")),
    path("v1/", include("modules.discovery.urls")),
    path("v1/", include("modules.trust.urls")),
    path("v1/", include("modules.inventory.urls")),
    path("schema/", SpectacularAPIView.as_view(), name="schema"),
    path(settings.ADMIN_PATH, admin.site.urls),
]

handler404 = "common.problems.not_found"
handler500 = "common.problems.server_error"
