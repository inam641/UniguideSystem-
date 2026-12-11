from django.urls import include, path
from rest_framework.routers import DefaultRouter

from apps.conversations.views import ConversationMessagesView, ConversationViewSet

router = DefaultRouter()
router.register("", ConversationViewSet, basename="conversation")

urlpatterns = [
    path("<uuid:conversation_id>/messages/", ConversationMessagesView.as_view(), name="conversation-messages"),
    path("", include(router.urls)),
]
