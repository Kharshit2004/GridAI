"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // Keep one canonical URL shape for every auth request. Both root URLs and
  // URLs that already end in /api are accepted from frontend env files.
  const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
  const API_URL = `${configuredApiUrl.replace(/\/+$/, "").replace(/\/api$/i, "")}/api`;

  // A stalled API request should not leave the login form disabled forever.
  const fetchWithTimeout = async (url, options = {}) => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 15000);
    try {
      return await fetch(url, { ...options, signal: controller.signal });
    } finally {
      clearTimeout(timeoutId);
    }
  };

  // Fetch the current user on mount
  useEffect(() => {
    const fetchUser = async () => {
      const token = localStorage.getItem("access_token");
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch(`${API_URL}/users/me`, {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const userData = await response.json();
          setUser(userData);
        } else {
          // Token invalid or expired
          localStorage.removeItem("access_token");
          setUser(null);
        }
      } catch {
        // A temporary API outage should not crash the login page. Leave the
        // token in place so an existing session can be restored when online.
      } finally {
        setLoading(false);
      }
    };

    fetchUser();
  }, [API_URL]);

  const login = async (email, password) => {
    try {
      const formData = new URLSearchParams();
      formData.append("username", email);
      formData.append("password", password);

      const response = await fetchWithTimeout(`${API_URL}/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: formData,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.detail || `Login failed (${response.status}).`);
      }

      if (!data.access_token) {
        throw new Error("The API did not return an access token. Check the backend login response.");
      }
      localStorage.setItem("access_token", data.access_token);

      // Fetch user profile immediately after login
      const userResp = await fetchWithTimeout(`${API_URL}/users/me`, {
        headers: {
          Authorization: `Bearer ${data.access_token}`,
        },
      });

      const userData = await userResp.json().catch(() => ({}));
      if (!userResp.ok) {
        localStorage.removeItem("access_token");
        throw new Error(userData.detail || `Could not load your profile (${userResp.status}).`);
      }
      setUser(userData);
      router.push("/dashboard");
      return { success: true };
    } catch (error) {
      const networkError = error instanceof TypeError;
      const timedOut = error?.name === "AbortError";
      try {
        localStorage.removeItem("access_token");
      } catch {
        // Storage can be unavailable in restricted browser contexts.
      }
      setUser(null);
      return {
        success: false,
        error: timedOut
          ? "The GridAI API took too long to respond. Check that the backend is running, then try again."
          : networkError
          ? `Cannot reach the GridAI API at ${API_URL}. Start the FastAPI backend and try again.`
          : error.message,
      };
    }
  };

  const register = async (fullName, email, password) => {
    try {
      const response = await fetch(`${API_URL}/auth/register`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          full_name: fullName,
          email,
          password,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Registration failed");
      }

      // Automatically push to verification page
      router.push(`/verify-email?email=${encodeURIComponent(email)}`);
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const verifyEmail = async (email, code) => {
    try {
      const response = await fetch(`${API_URL}/auth/verify-email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          code,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || "Verification failed");
      }

      router.push("/login");
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  };

  const logout = () => {
    localStorage.removeItem("access_token");
    setUser(null);
    router.push("/login");
  };

  const value = {
    user,
    loading,
    login,
    register,
    verifyEmail,
    logout,
    API_URL,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
