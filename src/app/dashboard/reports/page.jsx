"use client";

import { useState } from "react";
import { Award, BarChart3, DollarSign, Download, Users } from "lucide-react";
import { Button, Tabs } from "@heroui/react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import toast from "react-hot-toast";
import { useFetch } from "@/hooks/useFetch";
import { useAuth } from "@/context/AuthContext";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { DashboardSkeleton } from "@/components/shared/LoadingSkeleton";

export default function ReportsPage() {
  const { user } = useAuth();
  const isAdminUser = ["Super Admin", "Admin"].includes(user?.role);
  const [className, setClassName] = useState("All");
  const { data, loading } = useFetch(
    `/api/reports?className=${encodeURIComponent(className)}`
  );

  const exportCsv = () => {
    if (!data) return;
    const rows = [
      ["Section", "Metric", "Value"],
      ["Summary", "Filtered Students", data.summary?.studentCount ?? 0],
      ["Summary", "Average Exam %", data.summary?.avgPercentage ?? 0],
      ...(isAdminUser
        ? [
            ["Summary", "Total Collected ($)", data.summary?.totalCollected ?? 0],
            ["Summary", "Total Pending ($)", data.summary?.totalPending ?? 0],
          ]
        : []),
      ...(data.teacherReport || []).map((t) => [
        "Teacher Performance",
        t.fullName,
        `${t.score}%`,
      ]),
    ];
    const escapeCsv = (val) => {
      const str = String(val ?? "");
      return /[",\n]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };
    const csv = rows.map((r) => r.map(escapeCsv).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eduflow-report-${className.replace(/\s+/g, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Analytics report exported as CSV");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports & Analytics"
        description="Interactive institutional insights across enrollment, attendance, examinations, fees, and teacher performance"
        actions={
          <div className="flex items-center gap-2.5">
            <select
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            >
              <option value="All">All Classes</option>
              <option value="Grade 9">Grade 9</option>
              <option value="Grade 10">Grade 10</option>
              <option value="Grade 11">Grade 11</option>
              <option value="Grade 12">Grade 12</option>
            </select>
            <Button size="sm" variant="secondary" onPress={exportCsv}>
              <Download className="mr-1.5 h-4 w-4" /> Export CSV
            </Button>
          </div>
        }
      />

      {loading || !data ? (
        <DashboardSkeleton />
      ) : (
        <>
          <div className={`grid grid-cols-1 gap-4 sm:grid-cols-2 ${isAdminUser ? "lg:grid-cols-4" : "lg:grid-cols-2"}`}>
            <StatCard
              title="Filtered Students"
              value={data.summary?.studentCount ?? 0}
              icon={Users}
              subtitle={`${className} • active cohort`}
              tone="blue"
            />
            <StatCard
              title="Avg Exam Score"
              value={`${data.summary?.avgPercentage ?? 0}%`}
              icon={Award}
              subtitle="Mean examination result"
              tone="indigo"
            />
            {isAdminUser && (
              <>
                <StatCard
                  title="Fees Collected"
                  value={`$${Number(data.summary?.totalCollected || 0).toLocaleString()}`}
                  icon={DollarSign}
                  subtitle="Verified tuition & lab"
                  tone="emerald"
                />
                <StatCard
                  title="Fees Pending"
                  value={`$${Number(data.summary?.totalPending || 0).toLocaleString()}`}
                  icon={BarChart3}
                  subtitle="Receivable unpaid balance"
                  tone="rose"
                />
              </>
            )}
          </div>

          <Tabs className="w-full">
            <Tabs.ListContainer>
              <Tabs.List aria-label="Report Categories">
                <Tabs.Tab id="enrollment">
                  Enrollment
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab id="attendance">
                  Attendance
                  <Tabs.Indicator />
                </Tabs.Tab>
                <Tabs.Tab id="exams">
                  Exam Results
                  <Tabs.Indicator />
                </Tabs.Tab>
                {isAdminUser && (
                  <Tabs.Tab id="fees">
                    Fees Collection
                    <Tabs.Indicator />
                  </Tabs.Tab>
                )}
                <Tabs.Tab id="teachers">
                  Teacher Performance
                  <Tabs.Indicator />
                </Tabs.Tab>
              </Tabs.List>
            </Tabs.ListContainer>

            <Tabs.Panel id="enrollment" className="pt-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 text-base font-semibold">Student Enrollment by Class & Gender</h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.enrollmentReport}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="className" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="Male" fill="#2563eb" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Female" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Tabs.Panel>

            <Tabs.Panel id="attendance" className="pt-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 text-base font-semibold">Attendance Rate Trend (%)</h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={data.attendanceReport}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="date" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="rate"
                        name="Attendance %"
                        stroke="#10b981"
                        strokeWidth={2.5}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Tabs.Panel>

            <Tabs.Panel id="exams" className="pt-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 text-base font-semibold">Examination Grade Distribution</h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.examReport}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="grade" />
                      <YAxis allowDecimals={false} />
                      <Tooltip />
                      <Bar dataKey="count" name="Students" fill="#6366f1" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Tabs.Panel>

            {isAdminUser && (
              <Tabs.Panel id="fees" className="pt-4">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <h3 className="mb-4 text-base font-semibold">Fees Collection by Category ($)</h3>
                  <div className="h-80 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.feeReport}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                        <XAxis dataKey="feeType" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="collected" name="Collected ($)" fill="#10b981" radius={[6, 6, 0, 0]} />
                        <Bar dataKey="pending" name="Pending ($)" fill="#f43f5e" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </Tabs.Panel>
            )}

            <Tabs.Panel id="teachers" className="pt-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="mb-4 text-base font-semibold">Faculty Performance Index</h3>
                <div className="h-80 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.teacherReport}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                      <XAxis dataKey="name" />
                      <YAxis domain={[0, 100]} />
                      <Tooltip />
                      <Bar dataKey="score" name="Performance Score (%)" fill="#2563eb" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </Tabs.Panel>
          </Tabs>
        </>
      )}
    </div>
  );
}
