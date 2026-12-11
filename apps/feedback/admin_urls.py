from rest_framework.routers import DefaultRouter

from apps.feedback.views import AdminFeedbackViewSet

router = DefaultRouter()
router.register("", AdminFeedbackViewSet, basename="admin-feedback")

urlpatterns = router.urls
