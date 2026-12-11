from django.db import IntegrityError, transaction
from apps.accounts.models import ActivityLog
from rest_framework import generics
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.viewsets import ReadOnlyModelViewSet

from apps.accounts.permissions import IsAdminRole, IsStudent
from apps.feedback.models import Feedback
from apps.feedback.serializers import FeedbackCreateSerializer, FeedbackReadSerializer


class FeedbackCreateView(generics.CreateAPIView):
    serializer_class = FeedbackCreateSerializer
    permission_classes = [IsAuthenticated, IsStudent]

    def perform_create(self, serializer):
        try:
            with transaction.atomic():
                feedback = serializer.save()
        except IntegrityError as exc:
            raise ValidationError(
                {"message": "Feedback has already been submitted for this message."}
            ) from exc
        ActivityLog.objects.create(
            user=self.request.user,
            action="feedback",
            description=f"Submitted feedback for message {feedback.message_id}",
        )


class AdminFeedbackViewSet(ReadOnlyModelViewSet):
    queryset = Feedback.objects.select_related("user", "message").order_by("-created_at")
    serializer_class = FeedbackReadSerializer
    permission_classes = [IsAuthenticated, IsAdminRole]
