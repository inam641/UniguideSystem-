import api from "./api";

export const authService = {
  register: (payload) => api.post("/auth/register/", payload),
  login: (payload) => api.post("/auth/login/", payload),
  logout: (refresh, access) => api.post("/auth/logout/", { refresh }, {
    headers: access ? { Authorization: `Bearer ${access}` } : {},
  }),
  profile: () => api.get("/auth/profile/"),
  updateProfile: (payload) => api.patch("/auth/profile/", payload),
};
