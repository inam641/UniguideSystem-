import logging
from urllib.parse import quote, urljoin

import requests
from django.conf import settings

from apps.integrations.exceptions import (
    ChatbotInvalidResponse,
    ChatbotNotConfigured,
    ChatbotUnavailable,
)

logger = logging.getLogger(__name__)


class ChatbotClient:
    def _url(self, path):
        if not path:
            raise ChatbotNotConfigured("The chatbot endpoint has not been configured.")
        return urljoin(f"{settings.CHATBOT_SERVICE_URL}/", path.lstrip("/"))

    def _request(self, method, path, **kwargs):
        url = self._url(path)
        try:
            response = requests.request(
                method,
                url,
                timeout=settings.CHATBOT_API_TIMEOUT,
                **kwargs,
            )
            response.raise_for_status()
            return response.json()
        except requests.RequestException as exc:
            logger.warning("Chatbot service request failed (%s).", exc.__class__.__name__)
            raise ChatbotUnavailable("The chatbot service is unavailable.") from exc
        except ValueError as exc:
            logger.warning("Chatbot service returned invalid JSON.")
            raise ChatbotInvalidResponse("The chatbot service returned an invalid response.") from exc

    def send_question(self, conversation_id, question, language):
        data = self._request(
            "POST",
            settings.CHATBOT_CHAT_PATH,
            json={
                "conversation_id": str(conversation_id),
                "question": question,
                "language": language,
            },
        )
        if not isinstance(data, dict):
            raise ChatbotInvalidResponse("The chatbot response must be a JSON object.")
        answer = data.get("answer")
        citations = data.get("citations", [])
        retrieval_status = data.get("retrieval_status")
        response_language = data.get("language", language)
        is_grounded = data.get("is_grounded")
        if (
            not isinstance(answer, str)
            or not answer.strip()
            or not isinstance(citations, list)
            or not all(isinstance(item, dict) for item in citations)
            or not isinstance(retrieval_status, str)
            or not retrieval_status.strip()
            or not isinstance(response_language, str)
            or not response_language.strip()
            or response_language not in {"English", "Urdu", "Roman Urdu"}
            or len(retrieval_status) > 40
            or (is_grounded is not None and not isinstance(is_grounded, bool))
        ):
            raise ChatbotInvalidResponse("The chatbot response does not match the provisional contract.")
        return {
            "answer": answer,
            "language": response_language,
            "citations": citations,
            "retrieval_status": retrieval_status,
            "is_grounded": is_grounded,
        }

    def upload_document(self, document_file):
        data = self._request(
            "POST",
            settings.CHATBOT_UPLOAD_PATH,
            files={
                "file": (
                    document_file.name.rsplit("/", 1)[-1].rsplit("\\", 1)[-1],
                    document_file,
                    "application/pdf",
                )
            },
        )
        if not isinstance(data, dict):
            raise ChatbotInvalidResponse("The chatbot upload response must be a JSON object.")
        document_id = data.get("document_id")
        indexing_status = data.get("status")
        total_pages = data.get("total_pages")
        if not isinstance(document_id, str) or not document_id.strip():
            raise ChatbotInvalidResponse("The chatbot upload response has no document identifier.")
        if indexing_status is not None and not isinstance(indexing_status, str):
            raise ChatbotInvalidResponse("The chatbot upload status is invalid.")
        if total_pages is not None and (
            isinstance(total_pages, bool) or not isinstance(total_pages, int) or total_pages < 0
        ):
            raise ChatbotInvalidResponse("The chatbot upload page count is invalid.")
        return {
            "document_id": document_id,
            "status": indexing_status or "pending",
            "total_pages": total_pages,
        }

    def get_document_status(self, document_id):
        path_template = settings.CHATBOT_STATUS_PATH
        if not path_template:
            raise ChatbotNotConfigured("The chatbot document-status endpoint has not been configured.")
        path = path_template.replace("{document_id}", quote(str(document_id), safe=""))
        data = self._request("GET", path)
        if not isinstance(data, dict) or not isinstance(data.get("status"), str):
            raise ChatbotInvalidResponse("The chatbot status response is invalid.")
        return data["status"]
