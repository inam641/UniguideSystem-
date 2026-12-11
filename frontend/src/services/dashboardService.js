import api from "./api";

export const dashboardService = {
  admin: () => api.get("/admin/dashboard/"),
  users: (params) => api.get("/admin/users/", { params }),
};
