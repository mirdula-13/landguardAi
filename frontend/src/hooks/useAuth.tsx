import React, { createContext, useContext, useState, useCallback } from "react";
import { api } from "../services/api";
import { User } from "../types";

interface AuthContextValue {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (
    name: string,
    email: string,
    phoneNumber: string,
    password: string,
    role?: string
  ) => Promise<void>;
  logout: () => void;
  loading: boolean;
  error: string | null;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    const raw = localStorage.getItem("landguard_user");
    return raw ? JSON.parse(raw) : null;
  });

  const [token, setToken] = useState<string | null>(
    () => localStorage.getItem("landguard_token")
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const persist = (t: string, u: User) => {
    localStorage.setItem("landguard_token", t);
    localStorage.setItem("landguard_user", JSON.stringify(u));
    setToken(t);
    setUser(u);
  };

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);

    try {
      const { data } = await api.post("/auth/login", {
        email,
        password,
      });

      persist(data.token, data.user);
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
          "Login failed. Please check your credentials."
      );
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(
    async (
      name: string,
      email: string,
      phoneNumber: string,
      password: string,
      role?: string
    ) => {
      setLoading(true);
      setError(null);

      try {
        const { data } = await api.post("/auth/register", {
          name,
          email,
          phoneNumber,
          password,
          role,
        });

        persist(data.token, data.user);
      } catch (err: any) {
        setError(
          err.response?.data?.error || "Registration failed."
        );
        throw err;
      } finally {
        setLoading(false);
      }
    },
    []
  );

  const logout = useCallback(() => {
    localStorage.removeItem("landguard_token");
    localStorage.removeItem("landguard_user");

    setToken(null);
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        login,
        register,
        logout,
        loading,
        error,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);

  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return ctx;
}