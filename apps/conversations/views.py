from django.db import transaction
from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.exceptions import APIException, NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.throttling import ScopedRateThrottle
from rest_framework.views import APIView
from drf_spectacular.utils import extend_schema

from apps.accounts.permissions import IsStudent
from apps.accounts.models import ActivityLog
from apps.conversations.models import Conversation, Message
from apps.conversations.serializers import (
    AskQuestionSerializer,
    ConversationErrorSerializer,
    ConversationDetailSerializer,
    ConversationListSerializer,
    MessageResponseSerializer,
    MessageSerializer,
)
from apps.integrations.chatbot_client import ChatbotClient
from apps.integrations.exceptions import ChatbotIntegrationError


class ServiceUnavailable(APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = "The chatbot service is currently unavailable. Please try again later."
    default_code = "chatbot_unavailable"


class ConversationViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsStudent]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        queryset = Conversation.objects.filter(user=self.request.user)
        if self.action == "retrieve":
            queryset = queryset.prefetch_related("messages")
        return queryset

    lookup_value_regex = "[0-9a-fA-F-]{36}"

    def get_serializer_class(self):
        if self.action == "retrieve":
            return ConversationDetailSerializer
        return ConversationListSerializer

    def perform_create(self, serializer):
        conversation = serializer.save(user=self.request.user)
        ActivityLog.objects.create(
            user=self.request.user,
            action="conversation_create",
            description=f"Created conversation {conversation.pk}",
        )

    def perform_destroy(self, instance):
        conversation_id = instance.pk
        instance.delete()
        ActivityLog.objects.create(
            user=self.request.user,
            action="conversation_delete",
            description=f"Deleted conversation {conversation_id}",
        )


class ConversationMessagesView(APIView):
    permission_classes = [IsAuthenticated, IsStudent]
    throttle_classes = [ScopedRateThrottle]
    throttle_scope = "chat"

    @extend_schema(
        request=AskQuestionSerializer,
        responses={
            201: MessageResponseSerializer,
            400: ConversationErrorSerializer,
            503: ConversationErrorSerializer,
        },
        tags=["Conversations", "Integration"],
    )
    def post(self, request, conversation_id):
        serializer = AskQuestionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            conversation = Conversation.objects.get(id=conversation_id, user=request.user)
        except Conversation.DoesNotExist as exc:
            raise NotFound("Conversation not found.") from exc

        question = serializer.validated_data["question"]
        language = serializer.validated_data.get("language", conversation.language)
        with transaction.atomic():
            user_message = Message.objects.create(
                conversation=conversation,
                role=Message.Role.USER,
                content=question,
                language=language,
            )
            conversation.language = language
            if conversation.title == "New conversation":
                conversation.title = question[:200]
            conversation.updated_at = timezone.now()
            conversation.save(update_fields=["language", "title", "updated_at"])

        try:
            result = ChatbotClient().send_question(conversation.id, question, language)
        except ChatbotIntegrationError as exc:
            raise ServiceUnavailable() from exc

        assistant_message = Message.objects.create(
            conversation=conversation,
            role=Message.Role.ASSISTANT,
            content=result["answer"],
            language=result["language"],
            citations=result["citations"],
            retrieval_status=result["retrieval_status"],
        )
        conversation.updated_at = timezone.now()
        conversation.save(update_fields=["updated_at"])
        return Response(
            {
                "user_message": MessageSerializer(user_message).data,
                "assistant_message": MessageSerializer(assistant_message).data,
            },
            status=status.HTTP_201_CREATED,
        )
