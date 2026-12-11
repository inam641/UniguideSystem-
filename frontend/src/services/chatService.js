import api from "./api";

export const chatService = {
  listConversations: (params) => api.get("/conversations/", { params }),
  getConversation: (id) => api.get(`/conversations/${id}/`),
  createConversation: (payload = {}) => api.post("/conversations/", payload),
  updateConversation: (id, payload) => api.patch(`/conversations/${id}/`, payload),
  deleteConversation: (id) => api.delete(`/conversations/${id}/`),
  sendMessage: (id, payload) => api.post(`/conversations/${id}/messages/`, payload),
};
