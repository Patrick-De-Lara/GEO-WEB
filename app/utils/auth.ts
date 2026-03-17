export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("auth_token");
}

export function getUser(): any | null {
  if (typeof window === "undefined") return null;
  const userStr = localStorage.getItem("user");
  return userStr ? JSON.parse(userStr) : null;
}

export function getAuthProvider(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("auth_provider");
}

export function isAuthenticated(): boolean {
  const token = getAuthToken();
  const expiresAt = localStorage.getItem("expires_at");

  if (!token || !expiresAt) {
    return false;
  }

  // Check if token is expired
  const expiryDate = new Date(expiresAt);
  if (expiryDate < new Date()) {
    clearAuth();
    return false;
  }

  return true;
}

export function clearAuth(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem("auth_token");
  localStorage.removeItem("user");
  localStorage.removeItem("expires_at");
  localStorage.removeItem("auth_provider");
  localStorage.removeItem("remember_me");
}

export function setAuth(token: string, user: any, expiresAt: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("auth_token", token);
  localStorage.setItem("user", JSON.stringify(user));
  localStorage.setItem("expires_at", expiresAt);
}
