from rest_framework import serializers

from apps.conversations.models import Conversation, Message


class MessageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Message
        fields = (
            "id",
            "role",
            "content",
            "language",
            "citations",
            "retrieval_status",
            "created_at",
        )
        read_only_fields = fields


class ConversationListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Conversation
        fields = ("id", "title", "language", "created_at", "updated_at", "is_archived")
        read_only_fields = ("id", "created_at", "updated_at")


class ConversationDetailSerializer(ConversationListSerializer):
    messages = MessageSerializer(many=True, read_only=True)

    class Meta(ConversationListSerializer.Meta):
        fields = ConversationListSerializer.Meta.fields + ("messages",)


class AskQuestionSerializer(serializers.Serializer):
    question = serializers.CharField(max_length=10000, trim_whitespace=True)
    language = serializers.ChoiceField(choices=Conversation.Language.choices, required=False)


class MessageResponseSerializer(serializers.Serializer):
    user_message = MessageSerializer()
    assistant_message = MessageSerializer()


class ConversationErrorSerializer(serializers.Serializer):
    detail = serializers.CharField()
