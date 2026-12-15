import { api } from "./api";

export type ApiUser = {
  id: number;
  fullName: string;
  email: string;
  phone: string;
  jobTitle?: string | null;
  department?: string | null;
  role?: { id: number; roleName: string } | null;
  active?: boolean;
  createdAt?: string;
};

export type AuthResponse = { token: string; user: ApiUser };

export const authService = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>("/auth/login", { email, password }),
  register: (data: { name: string; email: string; phone: string; password: string }) =>
    api.post<AuthResponse>("/auth/register", data),
  me: () => api.get<ApiUser>("/auth/me"),
  updateMe: (data: {
    fullName: string;
    email: string;
    phone: string;
    jobTitle?: string;
    department?: string;
  }) => api.put<AuthResponse>("/auth/me", data),
  changePassword: (currentPassword: string, newPassword: string) =>
    api.post("/auth/change-password", { currentPassword, newPassword }),
  forgotPassword: (email: string) => api.post("/auth/forgot-password", { email }),
  verifyOtp: (email: string, otp: string) => api.post("/auth/verify-otp", { email, otp }),
  resetPassword: (email: string, otp: string, password: string) =>
    api.post("/auth/reset-password", { email, otp, password }),
};

/** Session-storage key used to pass a verified reset code from the code page to the reset page. */
export const RESET_CODE_KEY = "crm_reset_code";
