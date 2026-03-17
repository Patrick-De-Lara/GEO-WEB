import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

// Initialize Supabase
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
const hasSupabaseConfig = Boolean(supabaseUrl && supabaseAnonKey);

let supabase: SupabaseClient | null = null;
let useLocalFallback = !hasSupabaseConfig;

if (hasSupabaseConfig) {
  supabase = createClient(supabaseUrl, supabaseAnonKey);
}

export async function testSupabaseConnection(): Promise<{
  connected: boolean;
  usingFallback: boolean;
  message: string;
}> {
  if (!hasSupabaseConfig || !supabaseUrl || !supabaseAnonKey) {
    return {
      connected: false,
      usingFallback: true,
      message: "Supabase env is missing (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY).",
    };
  }

  try {
    const response = await fetch(`${supabaseUrl}/rest/v1/`, {
      method: "GET",
      headers: {
        apikey: supabaseAnonKey,
        Authorization: `Bearer ${supabaseAnonKey}`,
      },
    });

    if (!response.ok) {
      return {
        connected: false,
        usingFallback: useLocalFallback,
        message: `Supabase reachable but rejected request (${response.status}).`,
      };
    }

    return {
      connected: true,
      usingFallback: false,
      message: "Supabase connection OK.",
    };
  } catch (error) {
    return {
      connected: false,
      usingFallback: true,
      message:
        error instanceof Error
          ? `Supabase connection failed: ${error.message}`
          : "Supabase connection failed.",
    };
  }
}

async function apiRequest(
  endpoint: string,
  options: RequestInit = {}
): Promise<any> {
  // Reset request-level fallback so each call attempts Supabase first when configured.
  if (hasSupabaseConfig) {
    useLocalFallback = false;
  }

  // Try Supabase first
  if (supabase && !useLocalFallback && supabaseUrl && supabaseAnonKey) {
    try {
      const response = await fetch(`${supabaseUrl}/rest/v1${endpoint}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${supabaseAnonKey}`,
          "apikey": supabaseAnonKey,
          ...(options.headers as Record<string, string>),
        },
      });

      if (!response.ok) {
        throw new Error(`Supabase error: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.warn("Supabase fetch failed, falling back to local API:", error);
      useLocalFallback = true;
      // Continue to local fallback below
    }
  }

  // Fallback to local API
  const token = typeof window !== "undefined" ? localStorage.getItem("auth_token") : null;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "Accept": "application/json",
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "API request failed");
  }

  return data;
}

export const api = {
  login: (username: string, password: string) =>
    apiRequest("/login", {
      method: "POST",
      body: JSON.stringify({ username, password }),
    }),

  logout: () =>
    apiRequest("/logout", {
      method: "POST",
    }),

  checkToken: () => apiRequest("/check"),

  getUser: () => apiRequest("/user"),

  // Supabase specific - direct access if needed
  getSupabaseClient: () => supabase,
  isUsingFallback: () => useLocalFallback,
};