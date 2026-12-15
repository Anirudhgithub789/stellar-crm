import axios from "axios";

// Configure base URL through env; defaults for local dev.
const baseURL = "http://localhost:8080/api";
console.log("API Base URL:", baseURL);

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    try {
      const raw = localStorage.getItem("crm_auth_user") ?? sessionStorage.getItem("crm_auth_user");
      if (raw) {
        const u = JSON.parse(raw);
        if (u?.token) config.headers.Authorization = `Bearer ${u.token}`;
      }
    } catch {
      /* noop */
    }
  }
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err) => Promise.reject(err),
);
