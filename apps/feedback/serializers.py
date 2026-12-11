from rest_framework import serializers

from apps.conversations.models import Message
from apps.feedback.models import Feedback


class FeedbackCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Feedback
        fields = ("id", "message", "rating", "comment", "created_at")
        read_only_fields = ("id", "created_at")

    def validate_message(self, message):
        request = self.context["request"]
        if message.role != Message.Role.ASSISTANT:
            raise serializers.ValidationError("Feedback can only be submitted for assistant messages.")
        if message.conversation.user_id != request.user.id:
            raise serializers.ValidationError("You can only rate messages in your own conversations.")
        return message

    def create(self, validated_data):
        return Feedback.objects.create(user=self.context["request"].user, **validated_data)


class FeedbackReadSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source="user.email", read_only=True)
    message_content = serializers.CharField(source="message.content", read_only=True)

    class Meta:
        model = Feedback
        fields = (
            "id",
            "user",
            "user_email",
            "message",
            "message_content",
            "rating",
            "comment",
            "created_at",
        )
