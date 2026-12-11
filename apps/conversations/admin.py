from django.contrib import admin

from apps.conversations.models import Conversation, Message


class MessageInline(admin.TabularInline):
    model = Message
    extra = 0
    readonly_fields = ("role", "content", "language", "citations", "retrieval_status", "created_at")


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "title", "language", "is_archived", "updated_at")
    search_fields = ("user__email", "title")
    list_filter = ("language", "is_archived")
    inlines = [MessageInline]


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("id", "conversation", "role", "created_at")
    readonly_fields = ("conversation", "role", "content", "language", "citations", "retrieval_status", "created_at")
