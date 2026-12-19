"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { apiFetch, readJsonSafe } from "@/lib/api";

export function getSafeDashboardRedirect(candidate) {
  if (typeof candidate !== "string") return "/dashboard";
  const trimmed = candidate.trim();
  if (trimmed.startsWith("/dashboard") && !trimmed.startsWith("//") && !trimmed.includes("\\")) {
    return trimmed;
  }
  return "/dashboard";
}

function getRedirectFromLocation() {
  if (typeof window === "undefined") return "/dashboard";
  const params = new URLSearchParams(window.location.search);
  return getSafeDashboardRedirect(params.get("redirect"));
}

const AuthContext = createContext({
  user: null,
  loading: true,
  refreshUser: async () => {},
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  setUser: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const handlingUnauthorizedRef = useRef(false);
  const router = useRouter();

  const refreshUser = useCallback(async () => {
    try {
      const res = await apiFetch("/api/auth/me", { skipAuthEvent: true });
      if (res.ok) {
        const data = await readJsonSafe(res, "Unable to load profile");
        setUser(data.user || data.data || null);
      } else {
        setUser(null);
      }
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiFetch("/api/auth/me", { skipAuthEvent: true })
      .then((res) => (res.ok ? readJsonSafe(res, "Unable to load profile") : { user: null }))
      .then((data) => {
        if (active) setUser(data.user || data.data || null);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  // Redirect cleanly to login when any protected API returns 401 (expired/invalid JWT)
  useEffect(() => {
    const onUnauthorized = () => {
      if (handlingUnauthorizedRef.current) return;
      handlingUnauthorizedRef.current = true;
      setUser(null);
      toast.error("Your session has expired. Please sign in again.");
      const next =
        typeof window !== "undefined" && window.location.pathname.startsWith("/dashboard")
          ? `?redirect=${encodeURIComponent(window.location.pathname + window.location.search)}`
          : "";
      router.replace(`/login${next}`);
      setTimeout(() => {
        handlingUnauthorizedRef.current = false;
      }, 1500);
    };
    window.addEventListener("eduflow:unauthorized", onUnauthorized);
    return () => window.removeEventListener("eduflow:unauthorized", onUnauthorized);
  }, [router]);

  const login = async (email, password, redirectTo) => {
    const res = await apiFetch("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      skipAuthEvent: true,
    });
    const data = await readJsonSafe(res, "Sign in service unavailable");
    if (!res.ok) {
      throw new Error(data.message || data.error || "Sign in failed");
    }
    const loggedInUser = data.user || data.data;
    handlingUnauthorizedRef.current = false;
    setUser(loggedInUser);
    toast.success(`Welcome back, ${loggedInUser.name}`);
    const target = redirectTo ? getSafeDashboardRedirect(redirectTo) : getRedirectFromLocation();
    router.replace(target);
    router.refresh();
    return loggedInUser;
  };

  const register = async (payload) => {
    const res = await apiFetch("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
      skipAuthEvent: true,
    });
    const data = await readJsonSafe(res, "Registration service unavailable");
    if (!res.ok) {
      throw new Error(data.message || data.error || "Registration failed");
    }
    const createdUser = data.user || data.data;
    handlingUnauthorizedRef.current = false;
    setUser(createdUser);
    toast.success("Account created! Redirecting to dashboard...");
    router.replace("/dashboard");
    router.refresh();
    return createdUser;
  };

  const logout = async () => {
    try {
      await apiFetch("/api/auth/logout", { method: "POST", skipAuthEvent: true });
    } catch {
      // Clear client auth state even if the network request fails
    } finally {
      setUser(null);
      toast.success("Signed out successfully");
      router.replace("/login");
      router.refresh();
    }
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, refreshUser, login, register, logout, setUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
