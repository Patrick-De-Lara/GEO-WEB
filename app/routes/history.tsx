import type { Route } from "./+types/history";
import { useAuth } from "~/hooks/useAuth";
import React, { useEffect, useState } from "react";
import { Link } from "react-router";

interface HistoryItem {
  id: number;
  ip_address: string;
  country_name?: string;
  region_name?: string;
  city_name?: string;
  latitude?: number;
  longitude?: number;
  found: boolean;
  created_at: string;
}

interface Stats {
  total_searches: number;
  found_count: number;
  not_found_count: number;
  unique_ips: number;
}

export async function loader({ request }: Route.LoaderArgs) {
  return null;
}

export default function History({ loaderData }: Route.ComponentProps) {
  const { logout } = useAuth();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);

  const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
  const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;
  const SUPABASE_HISTORY_RPC = import.meta.env.VITE_SUPABASE_IP_HISTORY_RPC || "ip_history";
  const SUPABASE_STATS_RPC = import.meta.env.VITE_SUPABASE_IP_STATS_RPC || "ip_stats";
  const SUPABASE_DELETE_RPC = import.meta.env.VITE_SUPABASE_IP_DELETE_RPC || "ip_history_delete";
  const SUPABASE_CLEAR_RPC = import.meta.env.VITE_SUPABASE_IP_CLEAR_RPC || "ip_history_clear";

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("auth_token");
      const authProvider = localStorage.getItem("auth_provider");
      const localUser = localStorage.getItem("user");
      const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";
      const isUuidToken = Boolean(
        token &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(token)
      );
      
      if (!token) {
        window.location.href = "/login";
        return;
      }

      // Non-Laravel tokens (Supabase/public RPC) should not be validated against /api/check.
      if ((authProvider && authProvider !== "local_api") || (!authProvider && isUuidToken)) {
        if (!authProvider && isUuidToken) {
          localStorage.setItem("auth_provider", "supabase_public");
        }
        setUser(localUser ? JSON.parse(localUser) : null);
        await fetchHistory(token, API_URL);
        await fetchStats(token, API_URL);
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/check`, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "Authorization": `Bearer ${token}`,
          },
        });

        const data = await response.json();

        if (!response.ok || !data.success) {
          localStorage.clear();
          window.location.href = "/login";
          return;
        }

        setUser(data.data.user);
        await fetchHistory(token, API_URL);
        await fetchStats(token, API_URL);
        setLoading(false);
      } catch (err) {
        localStorage.clear();
        window.location.href = "/login";
      }
    };

    checkAuth();
  }, []);

  const fetchHistory = async (token: string, apiUrl: string) => {
    try {
      const authProvider = localStorage.getItem("auth_provider");
      const userStr = localStorage.getItem("user");
      const currentUser = userStr ? JSON.parse(userStr) : null;
      const useSupabase = Boolean(
        authProvider &&
          authProvider !== "local_api" &&
          SUPABASE_URL &&
          SUPABASE_ANON_KEY
      );

      if (useSupabase) {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${SUPABASE_HISTORY_RPC}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "apikey": SUPABASE_ANON_KEY,
            "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ p_user_id: currentUser?.id ?? null }),
        });

        const data = await response.json();
        const rows = data?.data ?? data;
        setHistory(Array.isArray(rows) ? rows : []);
        return;
      }

      const response = await fetch(`${apiUrl}/ip/history`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setHistory(data.data.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch history:", err);
    }
  };

  const fetchStats = async (token: string, apiUrl: string) => {
    try {
      const authProvider = localStorage.getItem("auth_provider");
      const userStr = localStorage.getItem("user");
      const currentUser = userStr ? JSON.parse(userStr) : null;
      const useSupabase = Boolean(
        authProvider &&
          authProvider !== "local_api" &&
          SUPABASE_URL &&
          SUPABASE_ANON_KEY
      );

      if (useSupabase) {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${SUPABASE_STATS_RPC}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "apikey": SUPABASE_ANON_KEY,
            "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ p_user_id: currentUser?.id ?? null }),
        });

        const data = await response.json();
        const statsData = data?.data ?? data;
        if (statsData) {
          setStats(statsData);
        }
        return;
      }

      const response = await fetch(`${apiUrl}/ip/stats`, {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });

      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (err) {
      console.error("Failed to fetch stats:", err);
    }
  };

  const handleDelete = async (id: number) => {
    const token = localStorage.getItem("auth_token");
    const authProvider = localStorage.getItem("auth_provider");
    const userStr = localStorage.getItem("user");
    const currentUser = userStr ? JSON.parse(userStr) : null;
    const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

    try {
      const useSupabase = Boolean(
        authProvider &&
          authProvider !== "local_api" &&
          SUPABASE_URL &&
          SUPABASE_ANON_KEY
      );

      if (useSupabase) {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${SUPABASE_DELETE_RPC}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "apikey": SUPABASE_ANON_KEY,
            "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ p_id: id, p_user_id: currentUser?.id ?? null }),
        });

        if (response.ok) {
          setHistory(history.filter((item) => item.id !== id));
          await fetchStats(token!, API_URL);
        }
        return;
      }

      const response = await fetch(`${API_URL}/ip/history/${id}`, {
        method: "DELETE",
        headers: {
          "Accept": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setHistory(history.filter(item => item.id !== id));
        await fetchStats(token!, API_URL);
      }
    } catch (err) {
      console.error("Failed to delete history:", err);
    }
  };

  const handleClearAll = async () => {
    if (!confirm("Are you sure you want to clear all history?")) return;

    const token = localStorage.getItem("auth_token");
    const authProvider = localStorage.getItem("auth_provider");
    const userStr = localStorage.getItem("user");
    const currentUser = userStr ? JSON.parse(userStr) : null;
    const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

    try {
      const useSupabase = Boolean(
        authProvider &&
          authProvider !== "local_api" &&
          SUPABASE_URL &&
          SUPABASE_ANON_KEY
      );

      if (useSupabase) {
        const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${SUPABASE_CLEAR_RPC}`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "apikey": SUPABASE_ANON_KEY,
            "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ p_user_id: currentUser?.id ?? null }),
        });

        if (response.ok) {
          setHistory([]);
          await fetchStats(token!, API_URL);
        }
        return;
      }

      const response = await fetch(`${API_URL}/ip/history`, {
        method: "DELETE",
        headers: {
          "Accept": "application/json",
          "Authorization": `Bearer ${token}`,
        },
      });

      if (response.ok) {
        setHistory([]);
        await fetchStats(token!, API_URL);
      }
    } catch (err) {
      console.error("Failed to clear history:", err);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 shadow">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                Search History
              </h1>
              <Link
                to="/geo"
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition text-sm"
              >
                Back to Map
              </Link>
            </div>
            <div className="flex items-center space-x-4">
              <span className="text-gray-700 dark:text-gray-300">
                {user?.email || "User"}
              </span>
              <button
                onClick={logout}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg transition"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
        {/* Statistics */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Total Searches</h3>
              <p className="text-3xl font-bold text-gray-900 dark:text-white mt-2">{stats.total_searches}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Found</h3>
              <p className="text-3xl font-bold text-green-600 dark:text-green-400 mt-2">{stats.found_count}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Not Found</h3>
              <p className="text-3xl font-bold text-red-600 dark:text-red-400 mt-2">{stats.not_found_count}</p>
            </div>
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
              <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">Unique IPs</h3>
              <p className="text-3xl font-bold text-blue-600 dark:text-blue-400 mt-2">{stats.unique_ips}</p>
            </div>
          </div>
        )}

        {/* History Table */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700 flex justify-between items-center">
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Search History</h2>
            {history.length > 0 && (
              <button
                onClick={handleClearAll}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm rounded-lg transition"
              >
                Clear All
              </button>
            )}
          </div>
          
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    IP Address
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Location
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Coordinates
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
                {history.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-8 text-center text-gray-500 dark:text-gray-400">
                      No search history yet
                    </td>
                  </tr>
                ) : (
                  history.map((item) => (
                    <tr key={item.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                        {item.ip_address}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.found ? `${item.city_name}, ${item.region_name}, ${item.country_name}` : "N/A"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {item.found && item.latitude && item.longitude 
                          ? `${item.latitude}, ${item.longitude}` 
                          : "N/A"}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          item.found 
                            ? "bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400" 
                            : "bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400"
                        }`}>
                          {item.found ? "Found" : "Not Found"}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                        {new Date(item.created_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="text-red-600 hover:text-red-900 dark:text-red-400 dark:hover:text-red-300"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
}