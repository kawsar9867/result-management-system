"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  LogOut,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { Avatar, Chip, Dropdown, Label } from "@heroui/react";
import { useAuth } from "@/context/AuthContext";
import { apiFetch, resolveAssetUrl } from "@/lib/api";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { NAV_ITEMS } from "@/components/layout/Sidebar";
import { ROLE_NAV_ACCESS } from "@/lib/rbac";

export function TopNavbar({ onMobileMenuOpen }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [notices, setNotices] = useState([]);

  // Load real notices from backend for notification bell (no fake/hardcoded data)
  useEffect(() => {
    if (!user) return;
    let active = true;
    apiFetch("/api/notices", { skipAuthEvent: true })
      .then((res) => (res.ok ? res.json() : { notices: [] }))
      .then((data) => {
        if (active) setNotices((data.notices || []).slice(0, 5));
      })
      .catch(() => {
        if (active) setNotices([]);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const allowedRoutes = ROLE_NAV_ACCESS[user?.role] || ROLE_NAV_ACCESS.Student;
  const matchingLinks = searchQuery.trim()
    ? NAV_ITEMS.filter(
        (item) =>
          allowedRoutes.includes(item.href) &&
          item.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const initials = (user?.name || "RM")
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
      {/* Left: Mobile toggle + Global Search */}
      <div className="flex flex-1 items-center gap-3">
        <button
          type="button"
          onClick={onMobileMenuOpen}
          className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 lg:hidden dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="relative w-full max-w-md">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={searchQuery}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && searchQuery.trim()) {
                if (matchingLinks.length > 0) {
                  router.push(matchingLinks[0].href);
                  setSearchQuery("");
                } else if (allowedRoutes.includes("/dashboard/results")) {
                  router.push(`/dashboard/results?search=${encodeURIComponent(searchQuery)}`);
                  setSearchQuery("");
                }
              }
            }}
            placeholder="Search sections, results, or students..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-indigo-500"
          />

          {searchFocused && searchQuery.trim() && (
            <div className="absolute left-0 right-0 top-11 z-40 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              {matchingLinks.length > 0 && (
                <div className="mb-1">
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    Sections
                  </p>
                  {matchingLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSearchQuery("")}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Icon className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
              {allowedRoutes.includes("/dashboard/results") && (
                <button
                  type="button"
                  onMouseDown={() => {
                    router.push(`/dashboard/results?search=${encodeURIComponent(searchQuery)}`);
                    setSearchQuery("");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Search className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                  <span>
                    Search results for <strong>&ldquo;{searchQuery}&rdquo;</strong>
                  </span>
                </button>
              )}
              {allowedRoutes.includes("/dashboard/students") && (
                <button
                  type="button"
                  onMouseDown={() => {
                    router.push(`/dashboard/students?search=${encodeURIComponent(searchQuery)}`);
                    setSearchQuery("");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Search className="h-4 w-4 text-violet-600 dark:text-violet-400" />
                  <span>
                    Search students for <strong>&ldquo;{searchQuery}&rdquo;</strong>
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Live Notifications + Theme Toggle + Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        <Dropdown>
          <button
            type="button"
            aria-label="Announcements"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Bell className="h-4 w-4" />
            {notices.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-indigo-600 px-1 text-[10px] font-bold text-white">
                {notices.length}
              </span>
            )}
          </button>
          <Dropdown.Popover className="w-80">
            <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Recent Announcements
              </p>
            </div>
            <Dropdown.Menu onAction={() => router.push("/dashboard/notices")}>
              {notices.length === 0 ? (
                <Dropdown.Item id="empty" textValue="No new announcements">
                  <span className="text-xs text-slate-500">No new announcements yet.</span>
                </Dropdown.Item>
              ) : (
                notices.map((n) => (
                  <Dropdown.Item key={n._id} id={n._id} textValue={n.title}>
                    <div className="flex flex-col gap-0.5 py-0.5">
                      <Label className="text-xs font-semibold">{n.title}</Label>
                      <span className="line-clamp-1 text-xs text-slate-500">{n.content}</span>
                    </div>
                  </Dropdown.Item>
                ))
              )}
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>

        <ThemeToggle />

        <Dropdown>
          <button
            type="button"
            className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1 pl-1.5 pr-2.5 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            <Avatar size="sm" color="accent">
              {user?.avatar && (
                <Avatar.Image src={resolveAssetUrl(user.avatar)} alt={user?.name || "User"} />
              )}
              <Avatar.Fallback>{initials}</Avatar.Fallback>
            </Avatar>
            <div className="hidden text-left md:block">
              <p className="max-w-[130px] truncate text-xs font-semibold text-slate-900 dark:text-white">
                {user?.name || "Loading..."}
              </p>
              <p className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
                {user?.role || "Account"}
              </p>
            </div>
          </button>

          <Dropdown.Popover className="w-60">
            <div className="border-b border-slate-100 px-3 py-2.5 dark:border-slate-800">
              <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {user?.name}
              </p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
              <div className="mt-1.5">
                <Chip size="sm" variant="soft" color="accent">
                  <ShieldCheck className="mr-1 h-3 w-3" />
                  <Chip.Label>{user?.role}</Chip.Label>
                </Chip>
              </div>
            </div>

            <Dropdown.Menu
              onAction={(key) => {
                if (key === "settings" || key === "profile") router.push("/dashboard/settings");
                if (key === "logout") logout();
              }}
            >
              <Dropdown.Item id="profile" textValue="My Profile">
                <UserIcon className="h-4 w-4 text-slate-500" />
                <Label>My Profile</Label>
              </Dropdown.Item>
              <Dropdown.Item id="settings" textValue="Settings">
                <Settings className="h-4 w-4 text-slate-500" />
                <Label>Account Settings</Label>
              </Dropdown.Item>
              <Dropdown.Item id="logout" textValue="Logout" variant="danger">
                <LogOut className="h-4 w-4" />
                <Label>Sign Out</Label>
              </Dropdown.Item>
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>
      </div>
    </header>
  );
}
