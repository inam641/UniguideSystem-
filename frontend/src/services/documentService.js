import api from "./api";

export const documentService = {
  list: (params) => api.get("/admin/documents/", { params }),
  upload: (payload) => api.post("/admin/documents/", payload, {
    headers: { "Content-Type": "multipart/form-data" },
  }),
  update: (id, payload) => api.patch(`/admin/documents/${id}/`, payload),
  remove: (id) => api.delete(`/admin/documents/${id}/`),
  refreshStatus: (id) => api.post(`/admin/documents/${id}/refresh-status/`),
};
