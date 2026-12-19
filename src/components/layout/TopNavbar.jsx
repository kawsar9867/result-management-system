"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  LogOut,
  Mail,
  Menu,
  Search,
  Settings,
  ShieldCheck,
  User as UserIcon,
} from "lucide-react";
import { Avatar, Chip, Dropdown, Label } from "@heroui/react";
import { useAuth } from "@/context/AuthContext";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { NAV_ITEMS } from "@/components/layout/Sidebar";
import { ROLE_NAV_ACCESS } from "@/lib/rbac";

const QUICK_MESSAGES = [
  {
    id: 1,
    sender: "Prof. Priya Nair",
    text: "Grade 10 Midterm marksheets are uploaded for verification.",
    time: "18m ago",
  },
  {
    id: 2,
    sender: "Accounts Desk",
    text: "December invoice reminders dispatched to pending guardians.",
    time: "2h ago",
  },
  {
    id: 3,
    sender: "Dr. Julian Vance",
    text: "Physics lab schedule finalized for Grade 11 & 12.",
    time: "Yesterday",
  },
];

const NOTIFICATIONS = [
  {
    id: 1,
    title: "Midterm Results Published",
    desc: "Grade 10 official report cards are live.",
    href: "/dashboard/results",
  },
  {
    id: 2,
    title: "Fee Payment Received",
    desc: "INV-2026-1006 cleared by Nadia Okafor.",
    href: "/dashboard/payments",
  },
  {
    id: 3,
    title: "New Notice Posted",
    desc: "Winter Semester Examination schedule released.",
    href: "/dashboard/notices",
  },
];

export function TopNavbar({ onMobileMenuOpen }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);

  const allowedRoutes = ROLE_NAV_ACCESS[user?.role] || ROLE_NAV_ACCESS["Super Admin"];
  const matchingLinks = searchQuery.trim()
    ? NAV_ITEMS.filter(
        (item) =>
          allowedRoutes.includes(item.href) &&
          item.label.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : [];

  const initials = (user?.name || "ED")
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 dark:border-slate-800 dark:bg-slate-900/90">
      {/* Left: Mobile toggle + Search */}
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
                } else if (allowedRoutes.includes("/dashboard/students")) {
                  router.push(`/dashboard/students?search=${encodeURIComponent(searchQuery)}`);
                  setSearchQuery("");
                }
              }
            }}
            placeholder="Search modules, students, or press Enter..."
            className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-blue-500"
          />

          {searchFocused && searchQuery.trim() && (
            <div className="absolute left-0 right-0 top-11 z-40 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-slate-900">
              {matchingLinks.length > 0 && (
                <div className="mb-1">
                  <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Modules
                  </p>
                  {matchingLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setSearchQuery("")}
                        className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <Icon className="h-4 w-4 text-blue-600" />
                        <span>{item.label}</span>
                      </Link>
                    );
                  })}
                </div>
              )}
              {allowedRoutes.includes("/dashboard/students") && (
                <button
                  type="button"
                  onMouseDown={() => {
                    router.push(
                      `/dashboard/students?search=${encodeURIComponent(searchQuery)}`
                    );
                    setSearchQuery("");
                  }}
                  className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-slate-700 hover:bg-blue-50 hover:text-blue-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <Search className="h-4 w-4 text-indigo-600" />
                  <span>
                    Search students for <strong>&ldquo;{searchQuery}&rdquo;</strong>
                  </span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Actions + User */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Notifications Dropdown */}
        <Dropdown>
          <button
            type="button"
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Bell className="h-4 w-4" />
            <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold text-white">
              {NOTIFICATIONS.length}
            </span>
          </button>
          <Dropdown.Popover className="w-80">
            <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Notifications
              </p>
            </div>
            <Dropdown.Menu onAction={(key) => router.push(String(key))}>
              {NOTIFICATIONS.map((n) => (
                <Dropdown.Item key={n.id} id={n.href} textValue={n.title}>
                  <div className="flex flex-col gap-0.5 py-0.5">
                    <Label className="text-xs font-semibold">{n.title}</Label>
                    <span className="text-xs text-slate-500">{n.desc}</span>
                  </div>
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>

        {/* Messages Dropdown */}
        <Dropdown>
          <button
            type="button"
            aria-label="Messages"
            className="relative hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-100 sm:flex dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Mail className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-indigo-500" />
          </button>
          <Dropdown.Popover className="w-80">
            <div className="border-b border-slate-100 px-3 py-2 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-900 dark:text-white">
                Recent Messages
              </p>
            </div>
            <Dropdown.Menu onAction={() => router.push("/dashboard/notices")}>
              {QUICK_MESSAGES.map((m) => (
                <Dropdown.Item key={m.id} id={String(m.id)} textValue={m.sender}>
                  <div className="flex flex-col gap-0.5 py-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <Label className="text-xs font-semibold">{m.sender}</Label>
                      <span className="text-[10px] text-slate-400">{m.time}</span>
                    </div>
                    <span className="line-clamp-1 text-xs text-slate-500">{m.text}</span>
                  </div>
                </Dropdown.Item>
              ))}
            </Dropdown.Menu>
          </Dropdown.Popover>
        </Dropdown>

        {/* Theme Toggle */}
        <ThemeToggle />

        {/* User Profile Dropdown */}
        <Dropdown>
          <button
            type="button"
            className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white py-1 pl-1.5 pr-2.5 transition-colors hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800"
          >
            <Avatar size="sm" color="accent">
              {user?.avatar && <Avatar.Image src={user.avatar} alt={user?.name || "User"} />}
              <Avatar.Fallback>{initials}</Avatar.Fallback>
            </Avatar>
            <div className="hidden text-left md:block">
              <p className="max-w-[130px] truncate text-xs font-semibold text-slate-900 dark:text-white">
                {user?.name || "Loading..."}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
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
                if (key === "settings") router.push("/dashboard/settings");
                if (key === "profile") router.push("/dashboard/settings");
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
