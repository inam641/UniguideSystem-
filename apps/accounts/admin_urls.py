from rest_framework.routers import DefaultRouter

from apps.accounts.views import AdminUserViewSet

router = DefaultRouter()
router.register("", AdminUserViewSet, basename="admin-user")

urlpatterns = router.urls
