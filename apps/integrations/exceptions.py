class ChatbotIntegrationError(Exception):
    pass


class ChatbotNotConfigured(ChatbotIntegrationError):
    pass


class ChatbotUnavailable(ChatbotIntegrationError):
    pass


class ChatbotInvalidResponse(ChatbotIntegrationError):
    pass
