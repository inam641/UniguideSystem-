from django.test import TestCase
from django.urls import reverse
from rest_framework.test import APIClient

from apps.accounts.models import User
from apps.conversations.models import Conversation
from apps.documents.models import HandbookDocument


class SharedApiTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.admin = User.objects.create_superuser(
            email="admin@example.com", password="Strong-password-723!"
        )
        self.student = User.objects.create_user(
            email="student@example.com", password="Strong-password-723!"
        )

    def test_dashboard_returns_database_counts(self):
        Conversation.objects.create(user=self.student)
        HandbookDocument.objects.create(
            title="Handbook",
            original_filename="handbook.pdf",
            document_version="2026",
            document_file="document_uploads/handbook.pdf",
            file_reference="document_uploads/handbook.pdf",
            uploaded_by=self.admin,
        )
        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/v1/admin/dashboard/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["total_users"], 2)
        self.assertEqual(response.data["total_students"], 1)
        self.assertEqual(response.data["total_admins"], 1)
        self.assertEqual(response.data["total_conversations"], 1)
        self.assertEqual(response.data["total_documents"], 1)
        self.assertIn("last_updated", response.data)

    def test_cors_is_restricted_to_configured_frontends(self):
        response = self.client.get(
            reverse("health"),
            HTTP_ORIGIN="http://localhost:5173",
        )
        self.assertEqual(
            response.headers.get("Access-Control-Allow-Origin"),
            "http://localhost:5173",
        )
        blocked = self.client.get(
            reverse("health"),
            HTTP_ORIGIN="https://untrusted.example",
        )
        self.assertIsNone(blocked.headers.get("Access-Control-Allow-Origin"))

    def test_public_health_and_schema_endpoints(self):
        health = self.client.get(reverse("health"))
        schema = self.client.get("/api/schema/")
        self.assertEqual(health.status_code, 200)
        self.assertEqual(health.data, {"status": "ok"})
        self.assertEqual(schema.status_code, 200)
