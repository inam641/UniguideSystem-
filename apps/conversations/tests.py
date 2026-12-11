from unittest.mock import patch

from django.test import override_settings
from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.conversations.models import Conversation, Message
from apps.integrations.exceptions import ChatbotUnavailable


class ConversationApiTests(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            email="student@example.com", password="Strong-password-723!"
        )
        self.other = User.objects.create_user(email="other@example.com", password="Strong-password-723!")
        self.client.force_authenticate(self.student)

    def test_conversation_history_is_owned_and_persisted(self):
        create = self.client.post(
            "/api/v1/conversations/",
            {"title": "Attendance", "language": "English"},
            format="json",
        )
        self.assertEqual(create.status_code, 201)
        conversation_id = create.data["id"]
        Message.objects.create(
            conversation_id=conversation_id,
            role=Message.Role.USER,
            content="Question",
            language="English",
        )

        detail = self.client.get(f"/api/v1/conversations/{conversation_id}/")
        self.assertEqual(detail.status_code, 200)
        self.assertEqual(len(detail.data["messages"]), 1)

        self.client.force_authenticate(self.other)
        hidden = self.client.get(f"/api/v1/conversations/{conversation_id}/")
        self.assertEqual(hidden.status_code, 404)

    @patch("apps.conversations.views.ChatbotClient.send_question")
    def test_chat_saves_question_and_external_answer(self, send_question):
        send_question.return_value = {
            "answer": "External answer",
            "language": "English",
            "citations": [{"document_title": "Handbook", "page_number": 2}],
            "retrieval_status": "success",
            "is_grounded": True,
        }
        conversation = Conversation.objects.create(user=self.student)
        response = self.client.post(
            f"/api/v1/conversations/{conversation.id}/messages/",
            {"question": "What is attendance?", "language": "English"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Message.objects.filter(conversation=conversation).count(), 2)
        assistant = Message.objects.get(role=Message.Role.ASSISTANT)
        self.assertEqual(assistant.citations[0]["page_number"], 2)
        send_question.assert_called_once_with(
            conversation.id, "What is attendance?", "English"
        )

    @patch(
        "apps.conversations.views.ChatbotClient.send_question",
        side_effect=ChatbotUnavailable(),
    )
    def test_chat_service_failure_returns_503_without_fake_answer(self, send_question):
        conversation = Conversation.objects.create(user=self.student)
        response = self.client.post(
            f"/api/v1/conversations/{conversation.id}/messages/",
            {"question": "What is attendance?"},
            format="json",
        )
        self.assertEqual(response.status_code, 503)
        self.assertEqual(Message.objects.filter(conversation=conversation).count(), 1)
        self.assertFalse(
            Message.objects.filter(conversation=conversation, role=Message.Role.ASSISTANT).exists()
        )

    @override_settings(CHATBOT_CHAT_PATH="/chat/")
    @patch("apps.integrations.chatbot_client.requests.request")
    def test_chatbot_client_validates_external_payload_and_timeout(self, request):
        from apps.integrations.chatbot_client import ChatbotClient
        from apps.integrations.exceptions import ChatbotInvalidResponse

        request.return_value.json.return_value = {
            "answer": "Found answer",
            "citations": [],
            "retrieval_status": "success",
        }
        self.assertEqual(
            ChatbotClient().send_question("id", "question", "English")["answer"],
            "Found answer",
        )
        request.assert_called_once()
        request.return_value.json.return_value = {"answer": "missing fields"}
        with self.assertRaises(ChatbotInvalidResponse):
            ChatbotClient().send_question("id", "question", "English")

    @override_settings(CHATBOT_CHAT_PATH="/chat/")
    @patch("apps.integrations.chatbot_client.requests.request", side_effect=__import__("requests").Timeout())
    def test_chatbot_client_converts_timeout_to_unavailable(self, request):
        from apps.integrations.chatbot_client import ChatbotClient
        from apps.integrations.exceptions import ChatbotUnavailable

        with self.assertRaises(ChatbotUnavailable):
            ChatbotClient().send_question("id", "question", "English")
