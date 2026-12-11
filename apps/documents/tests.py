import tempfile
from unittest.mock import patch

from django.test import override_settings
from django.urls import reverse
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.documents.models import HandbookDocument
from apps.integrations.exceptions import ChatbotUnavailable


class HandbookDocumentApiTests(APITestCase):
    def setUp(self):
        self.temp_media = tempfile.TemporaryDirectory()
        self.override = override_settings(
            MEDIA_ROOT=self.temp_media.name,
            CHATBOT_UPLOAD_PATH="/documents/",
        )
        self.override.enable()
        self.addCleanup(self.override.disable)
        self.addCleanup(self.temp_media.cleanup)
        self.admin = User.objects.create_superuser(
            email="admin@example.com", password="Strong-password-723!"
        )
        self.client.force_authenticate(self.admin)

    def upload(self, filename="handbook.pdf", content=b"%PDF-1.4 sample"):
        from django.core.files.uploadedfile import SimpleUploadedFile

        return self.client.post(
            "/api/v1/admin/documents/",
            {
                "title": "Handbook",
                "description": "Official student policies and guidance.",
                "document_version": "2026",
                "document_file": SimpleUploadedFile(filename, content, content_type="application/pdf"),
            },
            format="multipart",
        )

    @patch("apps.documents.views.ChatbotClient.upload_document")
    def test_upload_saves_metadata_and_external_status(self, upload_document):
        upload_document.return_value = {
            "document_id": "external-1",
            "status": "processing",
            "total_pages": 40,
        }
        response = self.upload()
        self.assertEqual(response.status_code, 201)
        document = HandbookDocument.objects.get()
        self.assertEqual(document.chatbot_document_id, "external-1")
        self.assertEqual(document.status, HandbookDocument.Status.PROCESSING)
        self.assertEqual(document.total_pages, 40)
        self.assertEqual(document.description, "Official student policies and guidance.")
        self.assertEqual(response.data["description"], document.description)
        self.assertTrue(document.file_reference)
        self.assertNotIn("file_reference", response.data)

    @patch(
        "apps.documents.views.ChatbotClient.upload_document",
        side_effect=ChatbotUnavailable(),
    )
    def test_unavailable_chatbot_is_reported_and_not_marked_complete(self, upload_document):
        response = self.upload()
        self.assertEqual(response.status_code, 503)
        document = HandbookDocument.objects.get()
        self.assertEqual(document.status, HandbookDocument.Status.FAILED)
        self.assertIsNone(document.chatbot_document_id)

    def test_rejects_non_pdf_and_non_admin_upload(self):
        response = self.upload(filename="handbook.txt", content=b"not a pdf")
        self.assertEqual(response.status_code, 400)
        student = User.objects.create_user(email="student@example.com", password="Strong-password-723!")
        self.client.force_authenticate(student)
        response = self.upload()
        self.assertEqual(response.status_code, 403)

    @override_settings(MAX_UPLOAD_SIZE=8)
    def test_rejects_file_over_configured_size_limit(self):
        response = self.upload(content=b"%PDF-1.4 larger-than-limit")
        self.assertEqual(response.status_code, 400)

    @patch("apps.documents.views.ChatbotClient.get_document_status", return_value="completed")
    @patch("apps.documents.views.ChatbotClient.upload_document")
    def test_index_status_is_refreshed_from_external_service(self, upload_document, get_status):
        upload_document.return_value = {
            "document_id": "external-2",
            "status": "pending",
            "total_pages": None,
        }
        created = self.upload()
        response = self.client.post(
            f"/api/v1/admin/documents/{created.data['id']}/refresh-status/",
            {},
            format="json",
        )
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["status"], "completed")
        get_status.assert_called_once_with("external-2")
