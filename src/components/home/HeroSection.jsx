"use client";

import Link from "next/link";
import {
  ArrowRight,
  Award,
  CheckCircle2,
  FileSpreadsheet,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { useAuth } from "@/context/AuthContext";

const GRADE_BARS = [
  { label: "A+", height: "86%", count: "42", color: "bg-indigo-600" },
  { label: "A", height: "72%", count: "35", color: "bg-blue-600" },
  { label: "A-", height: "54%", count: "26", color: "bg-indigo-500" },
  { label: "B", height: "38%", count: "18", color: "bg-blue-400" },
  { label: "C", height: "24%", count: "11", color: "bg-sky-400" },
  { label: "D", height: "14%", count: "6", color: "bg-slate-300 dark:bg-slate-600" },
];

const SAMPLE_RESULTS = [
  { name: "Aarav Sharma", exam: "Midterm 2026", gpa: "4.85", grade: "A+" },
  { name: "Maya Rahman", exam: "Midterm 2026", gpa: "4.40", grade: "A" },
  { name: "Daniel Brooks", exam: "Final Term", gpa: "3.90", grade: "A-" },
];

export function HeroSection() {
  const { user, loading } = useAuth();

  return (
    <section
      id="home"
      className="relative overflow-hidden bg-gradient-to-b from-slate-50 via-white to-white pb-16 pt-12 sm:pb-24 sm:pt-16 lg:pt-20 dark:from-slate-900/60 dark:via-slate-950 dark:to-slate-950"
    >
      {/* Subtle Decorative Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-0 h-[540px] bg-[radial-gradient(ellipse_at_top_right,_rgba(79,70,229,0.10),_transparent_60%),radial-gradient(ellipse_at_top_left,_rgba(37,99,235,0.08),_transparent_55%)]"
      />

      <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:px-8">
        {/* Left Copy */}
        <div className="lg:col-span-6">
          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-indigo-50/90 px-3.5 py-1.5 text-xs font-semibold text-indigo-700 dark:border-indigo-900/80 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Centralized Academic Assessment Platform</span>
          </div>

          <h1 className="text-4xl font-extrabold leading-[1.12] tracking-tight text-slate-900 sm:text-5xl lg:text-[54px] dark:text-white">
            Smart Result Management for{" "}
            <span className="bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
              Modern Education
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg dark:text-slate-400">
            Simplify academic result management with a secure, efficient, and
            intelligent platform. Manage students, examinations, marks, and
            academic performance in one place.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            {!loading && user ? (
              <Link
                href="/dashboard"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:brightness-110"
              >
                <LayoutDashboard className="h-4 w-4" />
                Open Your Dashboard
              </Link>
            ) : (
              <Link
                href="/register"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-indigo-600/25 transition-all hover:brightness-110"
              >
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
            <a
              href="#features"
              className="inline-flex h-12 items-center justify-center rounded-xl border border-slate-200 bg-white px-6 text-sm font-semibold text-slate-700 shadow-xs transition-colors hover:border-indigo-200 hover:bg-slate-50 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:text-indigo-400"
            >
              Explore Features
            </a>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              Role-Based Security
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Award className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              Configurable 5.00 GPA Scale
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              Printable Result Sheets
            </span>
          </div>
        </div>

        {/* Right Custom Dashboard Visual Preview */}
        <div className="lg:col-span-6">
          <div className="relative mx-auto max-w-xl rounded-3xl border border-slate-200/90 bg-white p-4 shadow-2xl shadow-slate-900/10 sm:p-6 dark:border-slate-800 dark:bg-slate-900 dark:shadow-black/40">
            {/* Window Topbar */}
            <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
                <span className="ml-2 text-xs font-semibold text-slate-700 dark:text-slate-200">
                  EduFlow RMS — Academic Overview
                </span>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                Sample UI
              </span>
            </div>

            {/* KPI Strip */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span className="text-[11px] font-semibold">Students</span>
                  <Users className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                </div>
                <p className="mt-1.5 text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
                  1,248
                </p>
                <p className="text-[10px] font-medium text-emerald-600 dark:text-emerald-400">
                  +6.4% this term
                </p>
              </div>
              <div className="rounded-2xl border border-slate-100 bg-slate-50/80 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400">
                  <span className="text-[11px] font-semibold">Exams</span>
                  <FileSpreadsheet className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
                </div>
                <p className="mt-1.5 text-lg font-bold text-slate-900 sm:text-xl dark:text-white">
                  14
                </p>
                <p className="text-[10px] font-medium text-slate-500 dark:text-slate-400">
                  3 published
                </p>
              </div>
              <div className="rounded-2xl border border-indigo-100 bg-indigo-50/70 p-3 dark:border-indigo-900/60 dark:bg-indigo-950/40">
                <div className="flex items-center justify-between text-indigo-700 dark:text-indigo-300">
                  <span className="text-[11px] font-semibold">Avg GPA</span>
                  <TrendingUp className="h-3.5 w-3.5" />
                </div>
                <p className="mt-1.5 text-lg font-bold text-indigo-950 sm:text-xl dark:text-white">
                  4.32
                </p>
                <p className="text-[10px] font-medium text-indigo-700 dark:text-indigo-300">
                  Out of 5.00
                </p>
              </div>
            </div>

            {/* Grade Distribution Mini Chart */}
            <div className="mt-4 rounded-2xl border border-slate-100 bg-white p-4 dark:border-slate-800 dark:bg-slate-950/50">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">
                    Grade Distribution
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Examination performance overview
                  </p>
                </div>
                <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
                  94.2% Pass
                </span>
              </div>
              <div className="grid h-32 grid-cols-6 items-end gap-2 pt-2 sm:gap-3">
                {GRADE_BARS.map((bar) => (
                  <div key={bar.label} className="flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                      {bar.count}
                    </span>
                    <div
                      className={`w-full rounded-t-lg transition-all duration-300 ${bar.color}`}
                      style={{ height: bar.height }}
                    />
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">
                      {bar.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Recent Results Mini Table */}
            <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-950/60">
              <div className="mb-2.5 flex items-center justify-between">
                <p className="text-xs font-bold text-slate-900 dark:text-white">
                  Recent Published Results
                </p>
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
                  Auto-Graded
                </span>
              </div>
              <div className="space-y-2">
                {SAMPLE_RESULTS.map((row) => (
                  <div
                    key={row.name}
                    className="flex items-center justify-between rounded-xl bg-white px-3 py-2 text-xs shadow-xs dark:bg-slate-900"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900 dark:text-white">
                        {row.name}
                      </p>
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        {row.exam}
                      </p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                        {row.gpa}
                      </span>
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                        {row.grade}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
