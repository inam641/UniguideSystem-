from rest_framework.test import APITestCase

from apps.accounts.models import User
from apps.conversations.models import Conversation, Message
from apps.feedback.models import Feedback


class FeedbackApiTests(APITestCase):
    def setUp(self):
        self.student = User.objects.create_user(
            email="student@example.com", password="Strong-password-723!"
        )
        self.other = User.objects.create_user(email="other@example.com", password="Strong-password-723!")
        self.conversation = Conversation.objects.create(user=self.student)
        self.assistant_message = Message.objects.create(
            conversation=self.conversation,
            role=Message.Role.ASSISTANT,
            content="Answer",
            language="English",
        )
        self.user_message = Message.objects.create(
            conversation=self.conversation,
            role=Message.Role.USER,
            content="Question",
            language="English",
        )

    def test_student_can_rate_own_assistant_message(self):
        self.client.force_authenticate(self.student)
        response = self.client.post(
            "/api/v1/feedback/",
            {"message": self.assistant_message.id, "rating": "helpful", "comment": "Thanks"},
            format="json",
        )
        self.assertEqual(response.status_code, 201)
        self.assertEqual(Feedback.objects.get().user, self.student)

    def test_feedback_requires_assistant_message_and_ownership(self):
        self.client.force_authenticate(self.student)
        response = self.client.post(
            "/api/v1/feedback/",
            {"message": self.user_message.id, "rating": "helpful"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

        self.client.force_authenticate(self.other)
        response = self.client.post(
            "/api/v1/feedback/",
            {"message": self.assistant_message.id, "rating": "not_helpful"},
            format="json",
        )
        self.assertEqual(response.status_code, 400)

    def test_admin_can_review_feedback(self):
        Feedback.objects.create(
            user=self.student,
            message=self.assistant_message,
            rating=Feedback.Rating.HELPFUL,
        )
        admin = User.objects.create_superuser(email="admin@example.com", password="Strong-password-723!")
        self.client.force_authenticate(admin)
        response = self.client.get("/api/v1/admin/feedback/")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["count"], 1)
