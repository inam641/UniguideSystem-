import uuid
from pathlib import Path

from django.conf import settings
from django.core.files.storage import default_storage
from django.db import models
from django.utils.text import get_valid_filename


def document_upload_path(instance, filename):
    safe_name = get_valid_filename(Path(filename).name)[:120] or "handbook.pdf"
    return f"document_uploads/{uuid.uuid4().hex}_{safe_name}"


class HandbookDocument(models.Model):
    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        PROCESSING = "processing", "Processing"
        COMPLETED = "completed", "Completed"
        FAILED = "failed", "Failed"

    title = models.CharField(max_length=200)
    description = models.TextField(blank=True, max_length=2000)
    original_filename = models.CharField(max_length=255)
    document_version = models.CharField(max_length=80)
    document_file = models.FileField(upload_to=document_upload_path)
    file_reference = models.CharField(max_length=500, blank=True)
    total_pages = models.PositiveIntegerField(null=True, blank=True)
    status = models.CharField(max_length=12, choices=Status.choices, default=Status.PENDING)
    is_active = models.BooleanField(default=True)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name="uploaded_documents",
    )
    chatbot_document_id = models.CharField(max_length=200, null=True, blank=True, unique=True)
    uploaded_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-uploaded_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["title", "document_version"],
                name="unique_handbook_title_version",
            )
        ]
        indexes = [models.Index(fields=["is_active", "status"])]

    def __str__(self):
        return f"{self.title} ({self.document_version})"

    def delete(self, *args, **kwargs):
        file_name = self.document_file.name
        result = super().delete(*args, **kwargs)
        if file_name:
            default_storage.delete(file_name)
        return result
