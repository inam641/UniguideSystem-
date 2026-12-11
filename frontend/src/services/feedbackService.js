import api from "./api";

export const feedbackService = {
  submit: (payload) => api.post("/feedback/", payload),
  listAdmin: (params) => api.get("/admin/feedback/", { params }),
};
