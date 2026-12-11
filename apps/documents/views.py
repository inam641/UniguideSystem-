import logging

from django.db import IntegrityError
from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import APIException, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.accounts.models import ActivityLog
from apps.accounts.permissions import IsAdminRole
from apps.documents.models import HandbookDocument
from apps.documents.serializers import HandbookDocumentSerializer
from apps.integrations.chatbot_client import ChatbotClient
from apps.integrations.exceptions import (
    ChatbotIntegrationError,
    ChatbotInvalidResponse,
)

logger = logging.getLogger(__name__)


class IntegrationUnavailable(APIException):
    status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    default_detail = "The chatbot document service is unavailable."
    default_code = "chatbot_unavailable"


def normalize_status(value):
    allowed = {choice for choice, _ in HandbookDocument.Status.choices}
    normalized = value.strip().lower()
    if normalized not in allowed:
        raise ChatbotInvalidResponse("The chatbot returned an unsupported indexing status.")
    return normalized


class HandbookDocumentViewSet(viewsets.ModelViewSet):
    queryset = HandbookDocument.objects.select_related("uploaded_by").all()
    serializer_class = HandbookDocumentSerializer
    permission_classes = [IsAuthenticated, IsAdminRole]
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def perform_create(self, serializer):
        try:
            with transaction.atomic():
                document = serializer.save(uploaded_by=self.request.user)
        except IntegrityError as exc:
            raise ValidationError(
                {"document_version": "This handbook title and version already exist."}
            ) from exc

        try:
            with document.document_file.open("rb") as document_file:
                result = ChatbotClient().upload_document(document_file)
            document.chatbot_document_id = result["document_id"]
            normalized_status = normalize_status(result["status"])
            document.status = normalized_status
            document.total_pages = result["total_pages"]
            document.save(
                update_fields=["chatbot_document_id", "status", "total_pages", "updated_at"]
            )
        except ChatbotIntegrationError as exc:
            document.status = HandbookDocument.Status.FAILED
            document.save(
                update_fields=["chatbot_document_id", "status", "updated_at"]
            )
            logger.warning(
                "Handbook upload integration failed for record %s (%s).",
                document.pk,
                exc.__class__.__name__,
            )
            ActivityLog.objects.create(
                user=self.request.user,
                action="document_upload_failed",
                description=f"Chatbot upload failed for handbook record {document.pk}",
            )
            raise IntegrationUnavailable(
                {
                    "detail": "Handbook metadata was saved, but the chatbot upload failed.",
                    "document_id": document.pk,
                    "status": document.status,
                }
            ) from exc

        ActivityLog.objects.create(
            user=self.request.user,
            action="document_upload",
            description=f"Uploaded handbook record {document.pk}",
        )

    @action(detail=True, methods=["post"], url_path="refresh-status")
    def refresh_status(self, request, pk=None):
        document = self.get_object()
        if not document.chatbot_document_id:
            raise ValidationError({"detail": "This record has no chatbot document identifier."})
        try:
            current_status = ChatbotClient().get_document_status(document.chatbot_document_id)
            document.status = normalize_status(current_status)
            document.save(update_fields=["status", "updated_at"])
        except ChatbotIntegrationError as exc:
            logger.warning(
                "Handbook status integration failed for record %s (%s).",
                document.pk,
                exc.__class__.__name__,
            )
            raise IntegrationUnavailable() from exc
        ActivityLog.objects.create(
            user=request.user,
            action="document_status_refresh",
            description=f"Refreshed handbook status for record {document.pk}",
        )
        return Response(self.get_serializer(document).data)

    def perform_update(self, serializer):
        document = serializer.save()
        ActivityLog.objects.create(
            user=self.request.user,
            action="document_update",
            description=f"Updated handbook record {document.pk}",
        )

    def perform_destroy(self, instance):
        identifier = instance.pk
        instance.delete()
        ActivityLog.objects.create(
            user=self.request.user,
            action="document_delete",
            description=f"Deleted handbook record {identifier}",
        )
