import type { Route } from "./+types/dashboard";
import { useAuth } from "~/hooks/useAuth";
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import "leaflet/dist/leaflet.css";

interface LocationData {
  ip_address: string;
  country_code: string;
  country_name: string;
  region_name: string;
  city_name: string;
  latitude: number;
  longitude: number;
  zip_code: string;
}

export async function loader({ request }: Route.LoaderArgs) {
  return null;
}

export default function Dashboard({ loaderData }: Route.ComponentProps) {
  const { logout } = useAuth();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [ipAddress, setIpAddress] = useState("8.8.8.8");
  const [searching, setSearching] = useState(false);
  const [locationData, setLocationData] = useState<LocationData | null>(null);
  const [error, setError] = useState("");
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem("auth_token");
      
      if (!token) {
        window.location.href = "/login";
        return;
      }

      const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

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
        setLoading(false);
      } catch (err) {
        localStorage.clear();
        window.location.href = "/login";
      }
    };

    checkAuth();
  }, []);

  useEffect(() => {
    if (typeof window !== "undefined" && !loading && mapContainerRef.current && !mapRef.current) {
      import("leaflet").then((L) => {
        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
          iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
          shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
        });

        mapRef.current = L.map(mapContainerRef.current!).setView([14.5995, 120.9842], 6);

        L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
          maxZoom: 19,
        }).addTo(mapRef.current);
      });

      return () => {
        if (mapRef.current) {
          mapRef.current.remove();
          mapRef.current = null;
        }
      };
    }
  }, [loading]);

  const handleIpSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSearching(true);

    const token = localStorage.getItem("auth_token");
    const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";

    try {
      const response = await fetch(`${API_URL}/ip/search`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "Authorization": `Bearer ${token}`,
        },
        body: JSON.stringify({ ip_address: ipAddress }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setLocationData(data.data);
        
        // Update map
        if (mapRef.current && data.data.latitude && data.data.longitude) {
          const L = await import("leaflet");
          
          // Remove existing marker
          if (markerRef.current) {
            markerRef.current.remove();
          }

          // Add new marker
          markerRef.current = L.marker([data.data.latitude, data.data.longitude])
            .addTo(mapRef.current)
            .bindPopup(`
              <div class="text-sm">
                <strong>${data.data.city_name}, ${data.data.country_name}</strong><br/>
                IP: ${data.data.ip_address}<br/>
                Region: ${data.data.region_name}<br/>
                Coordinates: ${data.data.latitude}, ${data.data.longitude}
              </div>
            `)
            .openPopup();

          // Fly to location
          mapRef.current.flyTo([data.data.latitude, data.data.longitude], 10, {
            duration: 2
          });
        }
      } else {
        setError(data.message || "IP address not found");
        setLocationData(null);
      }
    } catch (err) {
      setError("Failed to search IP address. Please try again.");
      console.error("IP search error:", err);
    } finally {
      setSearching(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 dark:text-gray-400">Verifying authentication...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-100 dark:bg-gray-900">
      <nav className="bg-white dark:bg-gray-800 shadow z-10">
        <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center space-x-4">
              <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                GEO Dashboard
              </h1>
              <Link
                to="/history"
                className="px-4 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg transition text-sm"
              >
                View History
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

      <div className="bg-white dark:bg-gray-800 shadow-sm border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-full mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <form onSubmit={handleIpSearch} className="max-w-2xl mx-auto">
            <div className="flex gap-2">
              <input
                type="text"
                value={ipAddress}
                onChange={(e) => setIpAddress(e.target.value)}
                placeholder="Enter IP Address (e.g., 8.8.8.8)"
                className="flex-1 px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white outline-none transition"
                disabled={searching}
              />
              <button
                type="submit"
                disabled={searching}
                className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {searching ? "Searching..." : "Search"}
              </button>
            </div>
            
            {error && (
              <div className="mt-3 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            )}
            
            {locationData && (
              <div className="mt-3 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
                <div className="grid grid-cols-2 gap-2 text-sm text-gray-800 dark:text-gray-200">
                  <div><strong>IP:</strong> {locationData.ip_address}</div>
                  <div><strong>Country:</strong> {locationData.country_name}</div>
                  <div><strong>Region:</strong> {locationData.region_name}</div>
                  <div><strong>City:</strong> {locationData.city_name}</div>
                  <div><strong>Coordinates:</strong> {locationData.latitude}, {locationData.longitude}</div>
                  <div><strong>Zip:</strong> {locationData.zip_code || "N/A"}</div>
                </div>
              </div>
            )}
          </form>
        </div>
      </div>

      <div className="flex-1 relative">
        <div
          ref={mapContainerRef}
          className="absolute inset-0 w-full h-full"
          style={{ minHeight: "calc(100vh - 180px)" }}
        />
      </div>
    </div>
  );
}