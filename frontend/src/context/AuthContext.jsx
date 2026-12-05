import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authApi } from "../api/services";
import { setUnauthorizedHandler } from "../api/client";
import { useTheme } from "./ThemeContext";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const { setTheme } = useTheme();

  const clearAuth = useCallback(() => {
    localStorage.removeItem("planner_token");
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearAuth);
  }, [clearAuth]);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem("planner_token");
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const data = await authApi.me();
      setUser(data.user);
      if (data.user?.themePreference) {
        setTheme(data.user.themePreference);
      }
    } catch {
      clearAuth();
    } finally {
      setLoading(false);
    }
  }, [clearAuth, setTheme]);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (credentials) => {
    const data = await authApi.login(credentials);
    localStorage.setItem("planner_token", data.token);
    setUser(data.user);
    if (data.user?.themePreference) {
      setTheme(data.user.themePreference);
    }
    return data;
  };

  const register = async (payload) => {
    const data = await authApi.register(payload);
    localStorage.setItem("planner_token", data.token);
    setUser(data.user);
    return data;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      // Ignore network errors on stateless logout
    }
    clearAuth();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        login,
        register,
        logout,
        setUser,
        refreshUser: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
