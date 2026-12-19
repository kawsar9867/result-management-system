"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Spinner } from "@heroui/react";
import { Sidebar } from "./Sidebar";
import { TopNavbar } from "./TopNavbar";
import { useAuth } from "@/context/AuthContext";
import { canAccessRoute } from "@/lib/rbac";

export function DashboardShell({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, loading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();

  const isAuthorized = user ? canAccessRoute(user.role, pathname) : false;

  useEffect(() => {
    if (!loading && !user) {
      const next = pathname?.startsWith("/dashboard")
        ? `?redirect=${encodeURIComponent(pathname)}`
        : "";
      router.replace(`/login${next}`);
    } else if (!loading && user && !isAuthorized) {
      router.replace("/dashboard");
    }
  }, [loading, user, isAuthorized, pathname, router]);

  if (loading || !user || !isAuthorized) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 dark:bg-slate-950">
        <div className="flex flex-col items-center gap-3">
          <Spinner size="lg" />
          <p className="text-sm font-medium text-slate-500">
            {!loading && user && !isAuthorized ? "Redirecting to your dashboard..." : "Loading workspace..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-slate-100/70 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar
        collapsed={collapsed}
        setCollapsed={setCollapsed}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopNavbar onMobileMenuOpen={() => setMobileOpen(true)} />
        <main className="animate-fade-in mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
