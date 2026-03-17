import { useState, useEffect } from "react";
import { getUser, getAuthProvider, getAuthToken, isAuthenticated, clearAuth } from "~/utils/auth";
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

    const authProvider = getAuthProvider();
    const token = getAuthToken();
    const isUuidToken = Boolean(token && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token));

    // Non-Laravel providers should not be validated against Laravel /check.
    if ((authProvider && authProvider !== "local_api") || (!authProvider && isUuidToken)) {
      if (!authProvider && isUuidToken && typeof window !== "undefined") {
        localStorage.setItem("auth_provider", "supabase_public");
      }
      const localUser = getUser();
      setUser(localUser);
      setIsAuth(Boolean(localUser));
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
