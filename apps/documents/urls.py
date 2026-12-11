from rest_framework.routers import DefaultRouter

from apps.documents.views import HandbookDocumentViewSet

router = DefaultRouter()
router.register("", HandbookDocumentViewSet, basename="admin-document")

urlpatterns = router.urls
