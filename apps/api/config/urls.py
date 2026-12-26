from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView

from common.health import HealthView, ReadyView

admin.site.site_header = "Find Space"
admin.site.site_title = "Find Space"

urlpatterns = [
    path("v1/ready", ReadyView.as_view(), name="ready"),
    path("v1/health", HealthView.as_view(), name="health"),
    path("v1/", include("modules.identity.urls")),
    path("v1/", include("modules.geo.urls")),
    path("v1/", include("modules.discovery.urls")),
    path("v1/", include("modules.trust.urls")),
    path("v1/", include("modules.inventory.urls")),
    path("v1/", include("modules.messaging.urls")),
    path("v1/", include("modules.availability.urls")),
    path("v1/", include("modules.analytics.urls")),
    path("v1/", include("modules.reputation.urls")),
    path("v1/", include("modules.audit.urls")),
    path("v1/", include("modules.commerce.urls")),
    path("v1/", include("modules.authority.urls")),
    path("v1/", include("modules.ai.urls")),
    path("schema/", SpectacularAPIView.as_view(), name="schema"),
    path(settings.ADMIN_PATH, admin.site.urls),
    # Development only (empty when DEBUG is off): Caddy serves uploaded photos in production.
    *static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT),
]

handler404 = "common.problems.not_found"
handler500 = "common.problems.server_error"
