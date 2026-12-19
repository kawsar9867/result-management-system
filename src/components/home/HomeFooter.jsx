import Link from "next/link";
import { GraduationCap } from "lucide-react";

const QUICK_LINKS = [
  { label: "Home", href: "#home" },
  { label: "Features", href: "#features" },
  { label: "About", href: "#about" },
  { label: "Contact", href: "#contact" },
  { label: "Login", href: "/login" },
  { label: "Register", href: "/register" },
];

const FEATURE_LINKS = [
  { label: "Student Management", href: "#features" },
  { label: "Teacher Management", href: "#features" },
  { label: "Examination Management", href: "#features" },
  { label: "Grade & GPA Calculation", href: "#features" },
  { label: "Performance Analytics", href: "#features" },
  { label: "Result Reports", href: "#features" },
];

export function HomeFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="sm:col-span-2 lg:col-span-2">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white">
                <GraduationCap className="h-5 w-5" />
              </div>
              <span className="text-base font-bold tracking-tight text-white">
                Result Management System
              </span>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-400">
              A centralized platform for managing students, teachers, classes,
              examinations, grading rules, and published academic results with
              role-based security.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Quick Links
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  {link.href.startsWith("/") ? (
                    <Link
                      href={link.href}
                      className="text-slate-400 transition-colors hover:text-white"
                    >
                      {link.label}
                    </Link>
                  ) : (
                    <a
                      href={link.href}
                      className="text-slate-400 transition-colors hover:text-white"
                    >
                      {link.label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {/* Feature Links */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Features
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              {FEATURE_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    className="text-slate-400 transition-colors hover:text-white"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-slate-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; 2026 Result Management System (EduFlow RMS). All rights reserved.</p>
          <p>Contact: Configured per institution inside Settings</p>
        </div>
      </div>
    </footer>
  );
}
