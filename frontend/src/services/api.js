import axios from "axios";

const baseURL = (import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api/v1").replace(/\/$/, "");

const api = axios.create({ baseURL, timeout: 30000 });
const refreshClient = axios.create({ baseURL, timeout: 30000 });

api.interceptors.request.use((config) => {
  const access = sessionStorage.getItem("uniguide_access");
  if (access) config.headers.Authorization = `Bearer ${access}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    if (error.response?.status !== 401 || !request || request._retry || request.url?.includes("/auth/")) {
      return Promise.reject(error);
    }

    const refresh = sessionStorage.getItem("uniguide_refresh");
    if (!refresh) {
      sessionStorage.removeItem("uniguide_access");
      return Promise.reject(error);
    }

    request._retry = true;
    try {
      const { data } = await refreshClient.post("/auth/token/refresh/", { refresh });
      sessionStorage.setItem("uniguide_access", data.access);
      if (data.refresh) sessionStorage.setItem("uniguide_refresh", data.refresh);
      request.headers.Authorization = `Bearer ${data.access}`;
      return api(request);
    } catch (refreshError) {
      sessionStorage.removeItem("uniguide_access");
      sessionStorage.removeItem("uniguide_refresh");
      return Promise.reject(refreshError);
    }
  },
);

export function getErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  const data = error?.response?.data;
  if (typeof data?.detail === "string") return data.detail;
  if (typeof data === "string") return data;
  if (data && typeof data === "object") {
    const first = Object.values(data).flat(Infinity).find((value) => typeof value === "string");
    if (first) return first;
  }
  if (error?.code === "ECONNABORTED") return "The request timed out. Please try again.";
  if (!error?.response) return "Can’t connect to UniGuide right now. Check your connection and try again.";
  return fallback;
}

export default api;
