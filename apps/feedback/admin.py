from django.contrib import admin

from apps.feedback.models import Feedback


@admin.register(Feedback)
class FeedbackAdmin(admin.ModelAdmin):
    list_display = ("user", "message", "rating", "created_at")
    list_filter = ("rating",)
    search_fields = ("user__email", "comment", "message__content")
    readonly_fields = ("user", "message", "rating", "comment", "created_at")
