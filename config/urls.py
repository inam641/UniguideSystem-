from django.contrib import admin
from django.urls import include, path
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from drf_spectacular.utils import extend_schema
from rest_framework import serializers


class HealthSerializer(serializers.Serializer):
    status = serializers.CharField()


@extend_schema(responses=HealthSerializer, tags=["Health"])
@api_view(["GET"])
@permission_classes([AllowAny])
def health(request):
    return Response({"status": "ok"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger-ui"),
    path("api/health/", health, name="health"),
    path("api/v1/auth/", include("apps.accounts.urls")),
    path("api/v1/conversations/", include("apps.conversations.urls")),
    path("api/v1/admin/documents/", include("apps.documents.urls")),
    path("api/v1/admin/users/", include("apps.accounts.admin_urls")),
    path("api/v1/feedback/", include("apps.feedback.urls")),
    path("api/v1/admin/feedback/", include("apps.feedback.admin_urls")),
    path("api/v1/admin/", include("apps.dashboard.urls")),
]
