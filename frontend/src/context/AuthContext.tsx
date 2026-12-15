import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type User = {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role?: string;
};

type AuthContextValue = {
  user: User | null;
  isAuthenticated: boolean;
  login: (email: string, _password: string, remember?: boolean) => Promise<User>;
  register: (data: { name: string; email: string; phone: string; password: string }) => Promise<User>;
  logout: () => void;
  hydrated: boolean;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);
const STORAGE_KEY = "crm_auth_user";

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY);
      if (raw) setUser(JSON.parse(raw));
    } catch {
      // ignore
    }
    setHydrated(true);
  }, []);

  const persist = (u: User, remember: boolean) => {
    const store = remember ? localStorage : sessionStorage;
    store.setItem(STORAGE_KEY, JSON.stringify(u));
  };

  const login: AuthContextValue["login"] = async (email, _password, remember = true) => {
    // Mock: real API call would go here via src/services/auth.ts
    const u: User = {
      id: "u_1",
      name: email.split("@")[0].replace(/\W/g, " ").replace(/\b\w/g, (m) => m.toUpperCase()) || "User",
      email,
      role: "Sales Manager",
    };
    setUser(u);
    persist(u, remember);
    return u;
  };

  const register: AuthContextValue["register"] = async (data) => {
    const u: User = { id: "u_new", name: data.name, email: data.email, role: "Sales Rep" };
    setUser(u);
    persist(u, true);
    return u;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, register, logout, hydrated }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
