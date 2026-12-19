"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Award,
  BarChart3,
  BookMarked,
  ChevronLeft,
  ChevronRight,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  LayoutDashboard,
  LogOut,
  Scale,
  Settings,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { ROLE_NAV_ACCESS } from "@/lib/rbac";

export const NAV_ITEMS = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard, group: "Main" },
  { label: "Students", href: "/dashboard/students", icon: Users, group: "Academic" },
  { label: "Teachers", href: "/dashboard/teachers", icon: UserCheck, group: "Academic" },
  { label: "Classes", href: "/dashboard/classes", icon: Layers, group: "Academic" },
  { label: "Subjects", href: "/dashboard/subjects", icon: BookMarked, group: "Academic" },
  { label: "Examinations", href: "/dashboard/examinations", icon: FileSpreadsheet, group: "Results" },
  { label: "Results", href: "/dashboard/results", icon: Award, group: "Results" },
  { label: "Grade Management", href: "/dashboard/grades", icon: Scale, group: "Results" },
  { label: "Reports", href: "/dashboard/reports", icon: BarChart3, group: "System" },
  { label: "Settings", href: "/dashboard/settings", icon: Settings, group: "System" },
];

export function Sidebar({ collapsed, setCollapsed, mobileOpen, setMobileOpen }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();

  const allowedRoutes = ROLE_NAV_ACCESS[user?.role] || ROLE_NAV_ACCESS.Student;
  const visibleItems = NAV_ITEMS.filter((item) => allowedRoutes.includes(item.href));

  const isActive = (href) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  const navContent = (isMobile = false) => (
    <div className="flex h-full flex-col bg-slate-900 text-slate-300">
      {/* Brand Header */}
      <div className="flex h-16 items-center justify-between border-b border-slate-800 px-4">
        <Link
          href="/dashboard"
          onClick={() => isMobile && setMobileOpen(false)}
          className="flex items-center gap-3 overflow-hidden"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold tracking-tight text-white">
                EduFlow RMS
              </p>
              <p className="truncate text-[11px] font-medium text-slate-400">
                Result Management
              </p>
            </div>
          )}
        </Link>

        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-800 hover:text-white"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed(!collapsed)}
            className="hidden h-7 w-7 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/80 text-slate-400 transition-colors hover:bg-slate-700 hover:text-white lg:flex"
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="h-3.5 w-3.5" />
            ) : (
              <ChevronLeft className="h-3.5 w-3.5" />
            )}
          </button>
        )}
      </div>

      {/* Role indicator pill */}
      {(!collapsed || isMobile) && (
        <div className="px-4 pt-4 pb-1">
          <div className="rounded-lg border border-slate-800 bg-slate-800/50 px-3 py-2">
            <p className="text-[10px] font-semibold uppercase tracking-widest text-slate-500">
              Workspace Role
            </p>
            <p className="mt-0.5 text-xs font-semibold text-indigo-300">
              {user?.role || "Member"}
            </p>
          </div>
        </div>
      )}

      {/* Navigation Links */}
      <nav
        className="flex-1 space-y-1 overflow-y-auto px-3 py-3"
        aria-label="Sidebar Navigation"
      >
        {visibleItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => isMobile && setMobileOpen(false)}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                active
                  ? "bg-indigo-600 text-white shadow-sm shadow-indigo-950/50"
                  : "text-slate-400 hover:bg-slate-800/80 hover:text-slate-100"
              }`}
            >
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                  active ? "text-white" : "text-slate-500 group-hover:text-indigo-300"
                }`}
              />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </Link>
          );
        })}
      </nav>

      {/* Bottom Sign Out */}
      <div className="border-t border-slate-800 p-3">
        <button
          type="button"
          onClick={logout}
          title={collapsed && !isMobile ? "Sign Out" : undefined}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-300"
        >
          <LogOut className="h-[18px] w-[18px] shrink-0" />
          {(!collapsed || isMobile) && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Dark Navy Sidebar */}
      <aside
        className={`no-print hidden shrink-0 bg-slate-900 transition-all duration-200 lg:block ${
          collapsed ? "w-[74px]" : "w-64"
        }`}
      >
        <div className="sticky top-0 h-screen">{navContent(false)}</div>
      </aside>

      {/* Mobile Drawer Overlay */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-10 h-full w-72 bg-slate-900 shadow-2xl">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
