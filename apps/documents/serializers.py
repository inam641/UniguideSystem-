from pathlib import Path

from django.conf import settings
from django.utils.text import get_valid_filename
from rest_framework import serializers

from apps.documents.models import HandbookDocument


class HandbookDocumentSerializer(serializers.ModelSerializer):
    document_file = serializers.FileField(write_only=True, required=False)

    class Meta:
        model = HandbookDocument
        fields = (
            "id",
            "title",
            "description",
            "original_filename",
            "document_version",
            "document_file",
            "total_pages",
            "status",
            "is_active",
            "uploaded_by",
            "chatbot_document_id",
            "uploaded_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "original_filename",
            "total_pages",
            "status",
            "uploaded_by",
            "chatbot_document_id",
            "uploaded_at",
            "updated_at",
        )

    def validate_document_file(self, file):
        if self.instance is not None:
            raise serializers.ValidationError(
                "Replacing a handbook file requires the chatbot team's agreed upload workflow."
            )
        if file.size > settings.MAX_UPLOAD_SIZE:
            raise serializers.ValidationError(
                f"File size must not exceed {settings.MAX_UPLOAD_SIZE} bytes."
            )
        if Path(file.name).suffix.lower() != ".pdf":
            raise serializers.ValidationError("Only PDF handbook files are accepted.")
        initial_position = file.tell()
        file.seek(0)
        signature = file.read(5)
        file.seek(initial_position)
        if signature != b"%PDF-":
            raise serializers.ValidationError("The uploaded file is not a valid PDF.")
        return file

    def validate(self, attrs):
        if self.instance is None and not attrs.get("document_file"):
            raise serializers.ValidationError({"document_file": "This field is required."})
        title = attrs.get("title", getattr(self.instance, "title", None))
        version = attrs.get("document_version", getattr(self.instance, "document_version", None))
        duplicate = HandbookDocument.objects.filter(title=title, document_version=version)
        if self.instance is not None:
            duplicate = duplicate.exclude(pk=self.instance.pk)
        if title and version and duplicate.exists():
            raise serializers.ValidationError(
                {"document_version": "This handbook title and version already exist."}
            )
        return attrs

    def create(self, validated_data):
        file = validated_data.pop("document_file")
        original_filename = get_valid_filename(Path(file.name).name)[:255]
        instance = HandbookDocument.objects.create(
            **validated_data,
            original_filename=original_filename,
            document_file=file,
            file_reference="",
        )
        instance.file_reference = instance.document_file.name
        instance.save(update_fields=["file_reference"])
        return instance
