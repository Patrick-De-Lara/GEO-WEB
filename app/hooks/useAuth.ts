import { useState, useEffect } from "react";
import { getUser, isAuthenticated, clearAuth } from "~/utils/auth";
import { api } from "~/utils/api";

export function useAuth() {
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isAuth, setIsAuth] = useState(false);

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    if (!isAuthenticated()) {
      setIsAuth(false);
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      // Verify token with backend
      const response = await api.checkToken();
      if (response.success) {
        setUser(response.data.user);
        setIsAuth(true);
      } else {
        clearAuth();
        setIsAuth(false);
        setUser(null);
      }
    } catch (error) {
      clearAuth();
      setIsAuth(false);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const logout = async () => {
    try {
      await api.logout();
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      clearAuth();
      setIsAuth(false);
      setUser(null);
      window.location.href = "/login";
    }
  };

  return {
    user,
    isAuthenticated: isAuth,
    loading,
    logout,
    checkAuth,
  };
}
