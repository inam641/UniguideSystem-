from django.contrib import admin

from apps.documents.models import HandbookDocument


@admin.register(HandbookDocument)
class HandbookDocumentAdmin(admin.ModelAdmin):
    list_display = ("title", "document_version", "status", "is_active", "uploaded_by", "uploaded_at")
    search_fields = ("title", "description", "original_filename", "chatbot_document_id")
    list_filter = ("status", "is_active")
    readonly_fields = ("original_filename", "file_reference", "chatbot_document_id", "uploaded_at", "updated_at")
