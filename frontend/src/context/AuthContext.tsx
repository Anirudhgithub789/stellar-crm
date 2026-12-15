import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { AUTH_STORAGE_KEY } from "@/services/api";
import { authService, type ApiUser, type AuthResponse } from "@/services/auth";

export type User = {
  id: string;
  name: string;
  email: string;
  phone: string;
  /** Text shown under the name: job title, or the account role. */
  role: string;
  roleName: string;
  jobTitle?: string;
  department?: string;
  avatar?: string;
};

type StoredAuth = User & { token: string };

type AuthContextValue = {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, password: string, remember?: boolean) => Promise<User>;
  register: (data: {
    name: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<User>;
  /** Saves a fresh login response, e.g. after the user edits their own profile. */
  applyAuth: (res: AuthResponse) => User;
  logout: () => void;
  hydrated: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const prettyRole = (r?: string | null) =>
  (r ?? "")
    .toLowerCase()
    .split("_")
    .filter(Boolean)
    .map((w) => (w === "rep" ? "Rep" : w[0].toUpperCase() + w.slice(1)))
    .join(" ");

export function toUser(u: ApiUser): User {
  const roleName = u.role?.roleName ?? "";
  return {
    id: String(u.id),
    name: u.fullName,
    email: u.email,
    phone: u.phone ?? "",
    roleName,
    role: u.jobTitle || prettyRole(roleName) || "Member",
    jobTitle: u.jobTitle ?? undefined,
    department: u.department ?? undefined,
  };
}

function readStored(): { auth: StoredAuth; remember: boolean } | null {
  try {
    const local = localStorage.getItem(AUTH_STORAGE_KEY);
    if (local) return { auth: JSON.parse(local), remember: true };
    const session = sessionStorage.getItem(AUTH_STORAGE_KEY);
    if (session) return { auth: JSON.parse(session), remember: false };
  } catch {
    // ignore unreadable storage
  }
  return null;
}

function clearStored() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);

  const persist = useCallback((res: AuthResponse, remember: boolean): User => {
    const u = toUser(res.user);
    clearStored();
    const store = remember ? localStorage : sessionStorage;
    store.setItem(
      AUTH_STORAGE_KEY,
      JSON.stringify({ ...u, token: res.token } satisfies StoredAuth),
    );
    setUser(u);
    return u;
  }, []);

  useEffect(() => {
    const stored = readStored();
    if (!stored?.auth?.token) {
      clearStored();
      setHydrated(true);
      return;
    }
    const { token, ...cached } = stored.auth;
    setUser(cached);
    setHydrated(true);
    // Refresh the profile from the server; an expired token is cleared by the API interceptor.
    authService
      .me()
      .then((res) => persist({ token, user: res.data }, stored.remember))
      .catch((e) => {
        if (e?.response?.status === 401) {
          clearStored();
          setUser(null);
        }
      });
  }, [persist]);

  const login: AuthContextValue["login"] = async (email, password, remember = true) => {
    const res = await authService.login(email.trim(), password);
    return persist(res.data, remember);
  };

  const register: AuthContextValue["register"] = async (data) => {
    const res = await authService.register({ ...data, email: data.email.trim() });
    return persist(res.data, true);
  };

  const applyAuth: AuthContextValue["applyAuth"] = (res) =>
    persist(res, readStored()?.remember ?? true);

  const logout = () => {
    clearStored();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, isAuthenticated: !!user, login, register, applyAuth, logout, hydrated }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
