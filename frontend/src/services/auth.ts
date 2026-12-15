import { api } from "./api";

export const authService = {
  login: (email: string, password: string) => api.post("/auth/login", { email, password }),
  register: (data: { name: string; email: string; phone: string; password: string }) =>
    api.post("/auth/register", data),
  forgotPassword: (email: string) => api.post("/auth/forgot-password", { email }),
  verifyOtp: (email: string, otp: string) => api.post("/auth/verify-otp", { email, otp }),
  resetPassword: (email: string, password: string) =>
    api.post("/auth/reset-password", { email, password }),
  logout: () => api.post("/auth/logout"),
};
