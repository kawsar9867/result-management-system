"use client";

import { useState } from "react";
import {
  Award,
  BarChart3,
  BookMarked,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  GraduationCap,
  Layers,
  LayoutDashboard,
  Scale,
  Settings,
  UserCheck,
  Users,
} from "lucide-react";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "analytics", label: "Grade Analytics" },
  { id: "results", label: "Published Results" },
];

const SIDEBAR_ITEMS = [
  { label: "Overview", icon: LayoutDashboard, active: true },
  { label: "Students", icon: Users },
  { label: "Teachers", icon: UserCheck },
  { label: "Classes", icon: Layers },
  { label: "Subjects", icon: BookMarked },
  { label: "Examinations", icon: FileSpreadsheet },
  { label: "Results", icon: Award },
  { label: "Grades", icon: Scale },
  { label: "Reports", icon: BarChart3 },
  { label: "Settings", icon: Settings },
];

const CLASS_PERF = [
  { cls: "Grade 9", pct: 79, gpa: "3.92" },
  { cls: "Grade 10", pct: 86, gpa: "4.35" },
  { cls: "Grade 11", pct: 82, gpa: "4.12" },
  { cls: "Grade 12", pct: 89, gpa: "4.58" },
];

const PREVIEW_RESULTS = [
  { student: "Aarav Sharma", id: "STU-001", marks: "458 / 500", pct: "91.6%", gpa: "4.85", grade: "A+", status: "Published" },
  { student: "Elena Rostova", id: "STU-002", marks: "430 / 500", pct: "86.0%", gpa: "4.60", grade: "A+", status: "Published" },
  { student: "Maya Rahman", id: "STU-003", marks: "392 / 500", pct: "78.4%", gpa: "4.20", grade: "A", status: "Published" },
  { student: "Daniel Brooks", id: "STU-004", marks: "348 / 500", pct: "69.6%", gpa: "3.70", grade: "A-", status: "Draft" },
];

export function DashboardPreviewSection() {
  const [activeTab, setActiveTab] = useState("overview");

  return (
    <section className="border-t border-slate-100 bg-white py-20 sm:py-24 dark:border-slate-900 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Dashboard Preview
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Designed Like a Modern Academic Command Center
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Explore an illustrative preview of the actual Result Management System
            interface. All metrics shown below are sample visual placeholders.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="mt-8 flex justify-center">
          <div className="inline-flex flex-wrap justify-center gap-1 rounded-2xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-900">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  activeTab === tab.id
                    ? "bg-white text-indigo-600 shadow-sm dark:bg-slate-800 dark:text-indigo-300"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* App Frame Preview */}
        <div className="mt-8 overflow-hidden rounded-3xl border border-slate-200/90 bg-slate-100 shadow-2xl shadow-slate-900/10 dark:border-slate-800 dark:bg-slate-950 dark:shadow-black/40">
          <div className="flex min-h-[400px]">
            {/* Mini Dark Navy Sidebar (desktop/tablet) */}
            <aside className="hidden w-52 shrink-0 flex-col bg-slate-900 p-4 text-slate-300 md:flex">
              <div className="mb-5 flex items-center gap-2.5 border-b border-slate-800 pb-4">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                  <GraduationCap className="h-4 w-4" />
                </div>
                <div className="leading-tight">
                  <p className="text-xs font-bold text-white">EduFlow RMS</p>
                  <p className="text-[10px] text-slate-400">Preview Mode</p>
                </div>
              </div>
              <div className="space-y-1">
                {SIDEBAR_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div
                      key={item.label}
                      className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium ${
                        item.active
                          ? "bg-indigo-600 text-white"
                          : "text-slate-400"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </div>
                  );
                })}
              </div>
            </aside>

            {/* Main Content Preview */}
            <div className="flex min-w-0 flex-1 flex-col bg-slate-50 dark:bg-slate-900/70">
              {/* Topbar */}
              <div className="flex items-center justify-between border-b border-slate-200/80 bg-white px-5 py-3.5 dark:border-slate-800 dark:bg-slate-900">
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {activeTab === "overview" && "Academic Overview"}
                    {activeTab === "analytics" && "Class Performance Analytics"}
                    {activeTab === "results" && "Results & Publication Queue"}
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Visual UI preview only — no live database records exposed
                  </p>
                </div>
                <span className="rounded-full bg-indigo-50 px-3 py-1 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  Sample Preview
                </span>
              </div>

              <div className="flex-1 p-4 sm:p-6">
                {activeTab === "overview" && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      {[
                        { label: "Students", value: "1,248", icon: Users, tone: "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/60 dark:text-indigo-400" },
                        { label: "Teachers", value: "64", icon: UserCheck, tone: "text-blue-600 bg-blue-50 dark:bg-blue-950/60 dark:text-blue-400" },
                        { label: "Published", value: "1,180", icon: CheckCircle2, tone: "text-emerald-600 bg-emerald-50 dark:bg-emerald-950/60 dark:text-emerald-400" },
                        { label: "Pending", value: "68", icon: Clock, tone: "text-amber-600 bg-amber-50 dark:bg-amber-950/60 dark:text-amber-400" },
                      ].map((kpi) => {
                        const Icon = kpi.icon;
                        return (
                          <div
                            key={kpi.label}
                            className="rounded-2xl border border-slate-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                                {kpi.label}
                              </span>
                              <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${kpi.tone}`}>
                                <Icon className="h-3.5 w-3.5" />
                              </div>
                            </div>
                            <p className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
                              {kpi.value}
                            </p>
                          </div>
                        );
                      })}
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="mb-4 text-sm font-bold text-slate-900 dark:text-white">
                        Class Average Performance (%)
                      </p>
                      <div className="space-y-3.5">
                        {CLASS_PERF.map((row) => (
                          <div key={row.cls} className="space-y-1.5">
                            <div className="flex items-center justify-between text-xs">
                              <span className="font-semibold text-slate-700 dark:text-slate-300">
                                {row.cls}
                              </span>
                              <span className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                                {row.pct}% • GPA {row.gpa}
                              </span>
                            </div>
                            <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-blue-500"
                                style={{ width: `${row.pct}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "analytics" && (
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Subject Pass Rate Breakdown
                      </p>
                      <div className="mt-4 space-y-3">
                        {[
                          { name: "Mathematics", rate: 95 },
                          { name: "Physics", rate: 89 },
                          { name: "English", rate: 97 },
                          { name: "Computer Science", rate: 94 },
                        ].map((s) => (
                          <div key={s.name} className="space-y-1">
                            <div className="flex justify-between text-xs">
                              <span className="font-medium text-slate-700 dark:text-slate-300">
                                {s.name}
                              </span>
                              <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                                {s.rate}%
                              </span>
                            </div>
                            <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800">
                              <div
                                className="h-full rounded-full bg-emerald-500"
                                style={{ width: `${s.rate}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                      <p className="text-sm font-bold text-slate-900 dark:text-white">
                        Default 5.00 GPA Grading Bands
                      </p>
                      <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
                        {[
                          ["80–100%", "A+ (5.00)"],
                          ["70–79%", "A (4.00)"],
                          ["60–69%", "A- (3.50)"],
                          ["50–59%", "B (3.00)"],
                          ["40–49%", "C (2.00)"],
                          ["33–39%", "D (1.00)"],
                          ["0–32%", "F (0.00)"],
                        ].map(([range, grade]) => (
                          <div
                            key={grade}
                            className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 dark:border-slate-800 dark:bg-slate-950"
                          >
                            <span className="text-slate-500 dark:text-slate-400">{range}</span>
                            <span className="font-bold text-indigo-600 dark:text-indigo-400">
                              {grade}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {activeTab === "results" && (
                  <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900">
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[540px] text-left text-xs">
                        <thead className="border-b border-slate-200/80 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                          <tr>
                            <th className="px-4 py-3">Student</th>
                            <th className="px-4 py-3">Total Marks</th>
                            <th className="px-4 py-3">Percentage</th>
                            <th className="px-4 py-3">GPA / Grade</th>
                            <th className="px-4 py-3">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {PREVIEW_RESULTS.map((row) => (
                            <tr key={row.id}>
                              <td className="px-4 py-3">
                                <p className="font-semibold text-slate-900 dark:text-white">
                                  {row.student}
                                </p>
                                <p className="text-[11px] text-slate-500">{row.id}</p>
                              </td>
                              <td className="px-4 py-3 font-medium text-slate-700 dark:text-slate-300">
                                {row.marks}
                              </td>
                              <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                                {row.pct}
                              </td>
                              <td className="px-4 py-3 font-bold text-indigo-600 dark:text-indigo-400">
                                {row.gpa} ({row.grade})
                              </td>
                              <td className="px-4 py-3">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                    row.status === "Published"
                                      ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                                      : "bg-amber-50 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                                  }`}
                                >
                                  {row.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
