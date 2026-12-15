import axios, { AxiosError } from "axios";

export const AUTH_STORAGE_KEY = "crm_auth_user";

const baseURL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, "") ||
  "http://localhost:8080/api";

export const api = axios.create({
  baseURL,
  headers: { "Content-Type": "application/json" },
});

function readStoredAuth(): { token?: string } | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY) ?? sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

api.interceptors.request.use((config) => {
  const token = readStoredAuth()?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (r) => r,
  (err: AxiosError) => {
    const url = err.config?.url ?? "";
    // An expired or invalid session: sign out and go back to the login page.
    if (
      err.response?.status === 401 &&
      !url.startsWith("/auth/") &&
      typeof window !== "undefined"
    ) {
      localStorage.removeItem(AUTH_STORAGE_KEY);
      sessionStorage.removeItem(AUTH_STORAGE_KEY);
      if (!window.location.pathname.startsWith("/auth")) window.location.assign("/auth/login");
    }
    return Promise.reject(err);
  },
);

/** The server's error message for a failed request, or the fallback text. */
export function apiError(err: unknown, fallback: string): string {
  const e = err as AxiosError<{ message?: string }>;
  if (e?.response?.data?.message) return e.response.data.message;
  if (e?.response?.status === 403) return "You don't have permission to do this";
  if (e?.code === "ERR_NETWORK")
    return "Cannot reach the server. Is the backend running on port 8080?";
  return fallback;
}
