from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema

from apps.accounts.models import ActivityLog
from apps.accounts.permissions import IsAdminRole
from apps.conversations.models import Conversation
from apps.dashboard.serializers import ActivityLogSerializer, AdminDashboardSerializer
from apps.documents.models import HandbookDocument
from apps.feedback.models import Feedback


class AdminDashboardView(APIView):
    permission_classes = [IsAuthenticated, IsAdminRole]

    @extend_schema(responses=AdminDashboardSerializer, tags=["Admin Dashboard"])
    def get(self, request):
        user_model = get_user_model()
        recent_activity = ActivityLog.objects.select_related("user")[:10]
        return Response(
            {
                "total_users": user_model.objects.count(),
                "total_students": user_model.objects.filter(role=user_model.Role.STUDENT).count(),
                "total_admins": user_model.objects.filter(role=user_model.Role.ADMIN).count(),
                "total_documents": HandbookDocument.objects.count(),
                "active_documents": HandbookDocument.objects.filter(is_active=True).count(),
                "total_conversations": Conversation.objects.count(),
                "total_feedback": Feedback.objects.count(),
                "last_updated": timezone.now(),
                "recent_activity": ActivityLogSerializer(recent_activity, many=True).data,
            }
        )
