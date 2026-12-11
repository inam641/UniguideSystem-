from rest_framework import serializers

from apps.accounts.models import ActivityLog


class AdminDashboardSerializer(serializers.Serializer):
    total_users = serializers.IntegerField()
    total_students = serializers.IntegerField()
    total_admins = serializers.IntegerField()
    total_documents = serializers.IntegerField()
    active_documents = serializers.IntegerField()
    total_conversations = serializers.IntegerField()
    total_feedback = serializers.IntegerField()
    last_updated = serializers.DateTimeField()
    recent_activity = serializers.ListField(child=serializers.DictField())


class ActivityLogSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source="user.email", read_only=True, allow_null=True)

    class Meta:
        model = ActivityLog
        fields = ("id", "user_email", "action", "description", "created_at")
