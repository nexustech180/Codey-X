import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { api } from "../../lib/api";

export interface AuthUser {
  id: string;
  email: string | null;
  displayName: string;
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  register: (email: string, password: string, displayName: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

const STORAGE_KEY = "codey-x:auth";

const AuthContext = createContext<AuthState | null>(null);

interface StoredAuth {
  user: AuthUser;
  accessToken: string;
}

function loadStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as StoredAuth) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [stored, setStored] = useState<StoredAuth | null>(() => loadStoredAuth());

  const persist = useCallback((next: StoredAuth | null) => {
    setStored(next);
    if (next) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } else {
      localStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const register = useCallback(
    async (email: string, password: string, displayName: string) => {
      const result = await api.post<{ accessToken: string; user: AuthUser }>("/auth/register", {
        email,
        password,
        displayName,
      });
      persist({ user: result.user, accessToken: result.accessToken });
    },
    [persist],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await api.post<{ accessToken: string; user: AuthUser }>("/auth/login", { email, password });
      persist({ user: result.user, accessToken: result.accessToken });
    },
    [persist],
  );

  const logout = useCallback(() => persist(null), [persist]);

  const value = useMemo<AuthState>(
    () => ({
      user: stored?.user ?? null,
      accessToken: stored?.accessToken ?? null,
      register,
      login,
      logout,
    }),
    [stored, register, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
