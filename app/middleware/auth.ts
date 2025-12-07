import { redirect } from "react-router";

export function requireAuth() {
  if (typeof window === "undefined") {
    return null;
  }

  const token = localStorage.getItem("auth_token");
  const expiresAt = localStorage.getItem("expires_at");

  if (!token || !expiresAt) {
    throw redirect("/login");
  }

  // Check if token is expired
  const expiryDate = new Date(expiresAt);
  if (expiryDate < new Date()) {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("user");
    localStorage.removeItem("expires_at");
    throw redirect("/login");
  }

  return { token };
}

export function redirectIfAuthenticated() {
  if (typeof window === "undefined") {
    return null;
  }

  const token = localStorage.getItem("auth_token");
  const expiresAt = localStorage.getItem("expires_at");

  if (token && expiresAt) {
    const expiryDate = new Date(expiresAt);
    if (expiryDate > new Date()) {
      throw redirect("/");
    }
  }

  return null;
}
