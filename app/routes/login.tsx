import { Form, useActionData, useNavigation } from "react-router";
import type { Route } from "./+types/login";
import React from "react";

export async function loader({ request }: Route.LoaderArgs) {
  // Loaders run on server-side, so we can't check localStorage here
  // Client-side redirect will be handled in the component if needed
  return null;
}

export async function action({ request }: Route.ActionArgs) {
  const formData = await request.formData();
  const email = formData.get("email");
  const password = formData.get("password");
  const remember = formData.get("remember");

  const API_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api";
  const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
  const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

  const emailValue = typeof email === "string" ? email : "";
  const passwordValue = typeof password === "string" ? password : "";

  let supabaseError: string | null = null;
  let publicUserError: string | null = null;
  let shouldFallbackToLocal = true;

  // Try Supabase Auth first when configured.
  if (SUPABASE_URL && SUPABASE_ANON_KEY && emailValue && passwordValue) {
    try {
      const supabaseResponse = await fetch(
        `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "apikey": SUPABASE_ANON_KEY,
            "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            email: emailValue,
            password: passwordValue,
          }),
        }
      );

      const supabaseData = await supabaseResponse.json();

      if (supabaseResponse.ok && supabaseData?.access_token) {
        const expiresIn = Number(supabaseData.expires_in || 3600);
        const expiresAt = new Date(Date.now() + expiresIn * 1000).toISOString();

        return {
          success: true,
          token: supabaseData.access_token,
          user: supabaseData.user,
          expires_at: expiresAt,
          auth_provider: "supabase_auth",
          remember: remember ? "true" : "false",
        };
      }

      supabaseError =
        supabaseData?.error_description ||
        supabaseData?.msg ||
        `Supabase login failed (${supabaseResponse.status})`;

      // Keep fallback enabled because Laravel and Supabase can have different user stores.
      shouldFallbackToLocal = true;
    } catch (error) {
      supabaseError = error instanceof Error ? error.message : "Supabase fetch failed";
    }
  }

  // Optional: authenticate against public.users via a secure RPC.
  // Expected RPC response shape: { token, user, expires_at }.
  if (SUPABASE_URL && SUPABASE_ANON_KEY && emailValue && passwordValue) {
    try {
      const rpcResponse = await fetch(`${SUPABASE_URL}/rest/v1/rpc/login_public_user`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
          "apikey": SUPABASE_ANON_KEY,
          "Authorization": `Bearer ${SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          p_email: emailValue,
          p_password: passwordValue,
        }),
      });

      const rpcData = await rpcResponse.json();

      if (rpcResponse.ok && rpcData?.token && rpcData?.user) {
        return {
          success: true,
          token: rpcData.token,
          user: rpcData.user,
          expires_at:
            rpcData.expires_at || new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          auth_provider: "supabase_public",
          remember: remember ? "true" : "false",
        };
      }

      publicUserError = rpcData?.message || `Public user login failed (${rpcResponse.status})`;
    } catch (error) {
      publicUserError = error instanceof Error ? error.message : "Public user RPC failed";
    }
  }

  if (supabaseError && !shouldFallbackToLocal) {
    return {
      error: `Supabase failed: ${supabaseError}`,
    };
  }

  try {
    const response = await fetch(`${API_URL}/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify({ email: emailValue, password: passwordValue }),
    });

    const data = await response.json();

    if (!response.ok) {
      return {
        error: data.message || "Login failed",
        errors: data.errors || {},
      };
    }

    // Return success data, client will handle storage
    if (data.success && data.data.token) {
      return {
        success: true,
        token: data.data.token,
        user: data.data.user,
        expires_at: data.data.expires_at,
        auth_provider: "local_api",
        remember: remember ? "true" : "false",
      };
    }

    return { error: "Login failed" };
  } catch (error) {
    const localError = error instanceof Error ? error.message : "Local API fetch failed";
    return {
      error: [
        supabaseError ? `Supabase failed: ${supabaseError}` : null,
        publicUserError ? `Public users failed: ${publicUserError}` : null,
        `Local API failed: ${localError}`,
      ]
        .filter(Boolean)
        .join(". "),
    };
  }
}

export default function Login() {
  const actionData = useActionData<typeof action>();
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  // Handle successful login on client-side
  React.useEffect(() => {
    if (actionData?.success) {
      localStorage.setItem("auth_token", actionData.token);
      localStorage.setItem("user", JSON.stringify(actionData.user));
      localStorage.setItem("expires_at", actionData.expires_at);
      localStorage.setItem("auth_provider", actionData.auth_provider || "local_api");
      
      if (actionData.remember === "true") {
        localStorage.setItem("remember_me", "true");
      }
      
      window.location.href = "/geo";
    }
  }, [actionData]);

  // Client-side redirect if already authenticated
  if (typeof window !== "undefined") {
    const token = localStorage.getItem("auth_token");
    const expiresAt = localStorage.getItem("expires_at");
    
    if (token && expiresAt && new Date(expiresAt) > new Date()) {
      window.location.href = "/geo";
      return null;
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-100 dark:bg-gray-900">
      <div className="max-w-md w-full bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">
            Welcome Back
          </h1>
          <p className="text-gray-600 dark:text-gray-400 mt-2">
            Sign in to your account
          </p>
        </div>

        {/* Error Message */}
        {actionData?.error && (
          <div className="mb-4 p-4 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-sm text-red-600 dark:text-red-400">
              {actionData.error}
            </p>
          </div>
        )}

        {/* Login Form */}
        <Form method="post" className="space-y-6">
          {/* email Field */}
          <div>
            <label
              htmlFor="email"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
            >
              email
            </label>
            <input
              type="text"
              id="email"
              name="email"
              placeholder="Enter your email"
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white outline-none transition"
              required
              disabled={isSubmitting}
            />
            {actionData?.errors?.email && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {actionData.errors.email[0]}
              </p>
            )}
          </div>

          {/* Password Field */}
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2"
            >
              Password
            </label>
            <input
              type="password"
              id="password"
              name="password"
              placeholder="••••••••"
              className="w-full px-4 py-3 border border-gray-300 dark:border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent dark:bg-gray-700 dark:text-white outline-none transition"
              required
              disabled={isSubmitting}
            />
            {actionData?.errors?.password && (
              <p className="mt-1 text-sm text-red-600 dark:text-red-400">
                {actionData.errors.password[0]}
              </p>
            )}
          </div>

          {/* Remember Me & Forgot Password */}
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <input
                type="checkbox"
                id="remember"
                name="remember"
                className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
              />
              <label
                htmlFor="remember"
                className="ml-2 block text-sm text-gray-700 dark:text-gray-300"
              >
                Remember me
              </label>
            </div>
            <a
              href="#"
              className="text-sm text-blue-600 hover:text-blue-500 dark:text-blue-400"
            >
              Forgot password?
            </a>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-3 px-4 rounded-lg transition duration-200 ease-in-out transform hover:scale-[1.02] focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
          >
            {isSubmitting ? "Signing In..." : "Sign In"}
          </button>
        </Form>

        {/* Test Account Note */}
        <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
          <p className="text-sm font-semibold text-center text-gray-800 dark:text-blue-300 mb-2">
            Test Account
          </p>
          <div className="text-xs text-gray-700 dark:text-gray-400 space-y-1">
            <p><strong>Email:</strong> test@example.com</p>
            <p><strong>Password:</strong> password</p>
          </div>
        </div>
      </div>
    </div>
  );
}
