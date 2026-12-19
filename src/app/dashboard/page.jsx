"use client";

import Link from "next/link";
import { useState } from "react";
import {
  Award,
  BookMarked,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Layers,
  Plus,
  Printer,
  RefreshCw,
  TrendingUp,
  UserCheck,
  Users,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Button } from "@heroui/react";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { DashboardSkeleton } from "@/components/shared/LoadingSkeleton";
import { RecentActivities } from "@/components/dashboard/RecentActivities";
import { RecentStudentsTable } from "@/components/dashboard/RecentStudentsTable";
import { ResultSheetModal } from "@/components/results/ResultSheetModal";

const PIE_COLORS = ["#4f46e5", "#3b82f6", "#8b5cf6", "#06b6d4", "#10b981", "#f59e0b"];

function AdminDashboard({ data, refetch }) {
  const { user } = useAuth();
  const stats = data?.stats || {};
  const charts = data?.charts || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name?.split(" ")[0] || "Admin"}`}
        description="Real-time overview of students, faculty, examinations, and published academic results."
        actions={
          <>
            <Button variant="secondary" size="sm" onPress={() => refetch()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Refresh
            </Button>
            <Link href="/dashboard/results">
              <Button size="sm" className="bg-indigo-600 text-white">
                <Plus className="mr-1.5 h-4 w-4" /> Enter Marks
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 2xl:grid-cols-7">
        <StatCard title="Students" value={stats.totalStudents ?? 0} icon={Users} tone="indigo" />
        <StatCard title="Teachers" value={stats.totalTeachers ?? 0} icon={UserCheck} tone="blue" />
        <StatCard title="Classes" value={stats.totalClasses ?? 0} icon={Layers} tone="violet" />
        <StatCard title="Subjects" value={stats.totalSubjects ?? 0} icon={BookMarked} tone="blue" />
        <StatCard title="Exams" value={stats.totalExaminations ?? 0} icon={FileSpreadsheet} tone="amber" />
        <StatCard title="Published" value={stats.publishedResults ?? 0} icon={CheckCircle2} tone="emerald" />
        <StatCard title="Pending" value={stats.pendingResults ?? 0} icon={Clock} tone="rose" />
      </div>

      {/* Academic Performance Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs xl:col-span-2 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            Grade Distribution
          </h2>
          <p className="mb-4 text-xs text-slate-500">
            Distribution of final grades across all recorded examination results
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.gradeDistribution || []}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="grade" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#4f46e5" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            Students by Class
          </h2>
          <p className="mb-4 text-xs text-slate-500">Active enrollment distribution</p>
          <div className="h-64">
            {(charts.classDistribution || []).length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-slate-400">
                No student records yet
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={charts.classDistribution}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={55}
                    outerRadius={82}
                    paddingAngle={3}
                  >
                    {charts.classDistribution.map((_, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Class Performance Bar */}
      {(charts.classPerformanceChart || []).length > 0 && (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-1 text-base font-bold text-slate-900 dark:text-white">
            Class Average Performance (%)
          </h2>
          <p className="mb-4 text-xs text-slate-500">Average percentage per class</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.classPerformanceChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                <XAxis dataKey="className" tick={{ fontSize: 12, fill: "#64748b" }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#64748b" }} />
                <Tooltip />
                <Bar dataKey="avgPercentage" name="Avg %" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <RecentStudentsTable students={data?.recentStudents || []} />
        </div>
        <div>
          <RecentActivities activities={data?.recentActivities || []} />
        </div>
      </div>
    </div>
  );
}

function TeacherDashboard({ data, refetch }) {
  const { user } = useAuth();
  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${user?.name?.split(" ")[0] || "Teacher"}`}
        description="Manage assigned classes, subjects, upcoming exams, and student marks entry."
        actions={
          <>
            <Button variant="secondary" size="sm" onPress={() => refetch()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Refresh
            </Button>
            <Link href="/dashboard/results">
              <Button size="sm" className="bg-indigo-600 text-white">
                <Award className="mr-1.5 h-4 w-4" /> Enter Marks
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard title="Assigned Classes" value={stats.assignedClassesCount ?? 0} icon={Layers} tone="indigo" />
        <StatCard title="Assigned Subjects" value={stats.assignedSubjectsCount ?? 0} icon={BookMarked} tone="violet" />
        <StatCard title="Total Students" value={stats.totalStudents ?? 0} icon={Users} tone="blue" />
        <StatCard title="Upcoming Exams" value={stats.upcomingExamsCount ?? 0} icon={FileSpreadsheet} tone="amber" />
        <StatCard title="Pending Drafts" value={stats.unpublishedResults ?? 0} icon={Clock} tone="rose" />
        <StatCard title="Published" value={stats.publishedResults ?? 0} icon={CheckCircle2} tone="emerald" />
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Assigned Subjects */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Assigned Subjects</h2>
            <Link href="/dashboard/subjects" className="text-xs font-semibold text-indigo-600 hover:underline">
              View All
            </Link>
          </div>
          {(data?.assignedSubjects || []).length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No subjects assigned yet.</p>
          ) : (
            <div className="space-y-2.5">
              {data.assignedSubjects.slice(0, 6).map((sub) => (
                <div
                  key={sub._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{sub.name}</p>
                    <p className="text-xs text-slate-500">
                      {sub.code} • {sub.className}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                    {sub.totalMarks} marks
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Examinations */}
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Upcoming Examinations</h2>
            <Link href="/dashboard/examinations" className="text-xs font-semibold text-indigo-600 hover:underline">
              Schedule
            </Link>
          </div>
          {(data?.upcomingExams || []).length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">No upcoming examinations scheduled.</p>
          ) : (
            <div className="space-y-2.5">
              {data.upcomingExams.map((ex) => (
                <div
                  key={ex._id}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-slate-950"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">{ex.title}</p>
                    <p className="text-xs text-slate-500">
                      {ex.className} • {ex.startDate} to {ex.endDate}
                    </p>
                  </div>
                  <StatusBadge status={ex.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recently Submitted Results */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Recently Submitted Results
          </h2>
          <Link href="/dashboard/results" className="text-xs font-semibold text-indigo-600 hover:underline">
            Manage Results
          </Link>
        </div>
        {(data?.recentResults || []).length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">No results submitted yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-4 py-3">Exam</th>
                  <th className="px-4 py-3">Marks</th>
                  <th className="px-4 py-3">GPA / Grade</th>
                  <th className="px-5 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.recentResults.map((r) => (
                  <tr key={r._id}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{r.studentName}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{r.examTitle}</td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {r.totalObtained}/{r.totalMax} ({r.percentage}%)
                    </td>
                    <td className="px-4 py-3 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {Number(r.gpa || 0).toFixed(2)} • {r.overallGrade}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge status={r.published ? "Published" : "Draft"} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StudentDashboard({ data, refetch }) {
  const { user } = useAuth();
  const [sheetResultId, setSheetResultId] = useState(null);
  const stats = data?.stats || {};
  const profile = data?.profile;
  const latestResult = data?.latestResult;

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Hello, ${user?.name?.split(" ")[0] || "Student"}`}
        description="View your academic profile, published examination results, GPA, and downloadable transcripts."
        actions={
          <>
            <Button variant="secondary" size="sm" onPress={() => refetch()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Refresh
            </Button>
            {latestResult && (
              <Button
                size="sm"
                className="bg-indigo-600 text-white"
                onPress={() => setSheetResultId(latestResult._id)}
              >
                <Printer className="mr-1.5 h-4 w-4" /> Result Sheet
              </Button>
            )}
          </>
        }
      />

      {/* Profile Banner */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {profile ? (
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Student Profile
              </p>
              <h2 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {profile.fullName}
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                ID: <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">{profile.studentId}</span> • {profile.className} - Section {profile.section} • Roll: {profile.rollNumber || "—"}
              </p>
            </div>
            <StatusBadge status={profile.status} />
          </div>
        ) : (
          <p className="text-sm text-slate-500">
            No student profile is linked to your account ({user?.email}) yet. Contact an administrator to link your student ID.
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard title="Current GPA" value={Number(stats.currentGpa || 0).toFixed(2)} icon={Award} tone="indigo" />
        <StatCard title="Overall Average" value={`${stats.overallPercentage ?? 0}%`} icon={TrendingUp} tone="blue" />
        <StatCard title="Latest Grade" value={stats.latestGrade || "—"} icon={CheckCircle2} tone="emerald" />
        <StatCard title="Published Results" value={stats.totalPublishedResults ?? 0} icon={FileSpreadsheet} tone="violet" />
      </div>

      {/* Latest Result Breakdown */}
      {latestResult && (
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Latest Published Result — {latestResult.examTitle}
              </h2>
              <p className="text-xs text-slate-500">
                Passed: {stats.passedSubjects} • Failed: {stats.failedSubjects} • Status: {latestResult.status}
              </p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              onPress={() => setSheetResultId(latestResult._id)}
            >
              <Printer className="mr-1.5 h-3.5 w-3.5" /> Download / Print PDF
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Subject</th>
                  <th className="px-4 py-3 text-center">Marks Obtained</th>
                  <th className="px-4 py-3 text-center">Grade</th>
                  <th className="px-5 py-3 text-center">Grade Point</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {(latestResult.marks || []).map((m, idx) => (
                  <tr key={idx}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{m.subjectName}</td>
                    <td className="px-4 py-3 text-center font-semibold">
                      {m.obtainedMarks} / {m.totalMarks}
                    </td>
                    <td className="px-4 py-3 text-center">
                      <span
                        className={`rounded-md px-2 py-0.5 text-xs font-bold ${
                          m.grade === "F"
                            ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                            : "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300"
                        }`}
                      >
                        {m.grade}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-center font-mono font-semibold">
                      {Number(m.gpa || 0).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Academic History */}
      <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Examination Result History
          </h2>
        </div>
        {(data?.resultHistory || []).length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            No published examination results available yet.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:bg-slate-950/60 dark:text-slate-400">
                <tr>
                  <th className="px-5 py-3">Examination</th>
                  <th className="px-4 py-3">Total Marks</th>
                  <th className="px-4 py-3">Percentage</th>
                  <th className="px-4 py-3">GPA / Grade</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Result Sheet</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {data.resultHistory.map((r) => (
                  <tr key={r._id}>
                    <td className="px-5 py-3 font-medium text-slate-900 dark:text-white">{r.examTitle}</td>
                    <td className="px-4 py-3 text-xs font-semibold">
                      {r.totalObtained} / {r.totalMax}
                    </td>
                    <td className="px-4 py-3 text-xs">{r.percentage}%</td>
                    <td className="px-4 py-3 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      {Number(r.gpa || 0).toFixed(2)} ({r.overallGrade})
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={r.status} />
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Button size="sm" variant="secondary" onPress={() => setSheetResultId(r._id)}>
                        <Printer className="mr-1 h-3.5 w-3.5" /> View PDF
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ResultSheetModal
        resultId={sheetResultId}
        isOpen={Boolean(sheetResultId)}
        onOpenChange={(open) => !open && setSheetResultId(null)}
      />
    </div>
  );
}

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useFetch("/api/dashboard/stats");

  if (loading) return <DashboardSkeleton />;

  if (error) {
    return (
      <div className="flex flex-col items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
        <p>{error}</p>
        <Button size="sm" variant="secondary" onPress={() => refetch()}>
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Retry
        </Button>
      </div>
    );
  }

  if (user?.role === "Student") {
    return <StudentDashboard data={data} refetch={refetch} />;
  }
  if (user?.role === "Teacher") {
    return <TeacherDashboard data={data} refetch={refetch} />;
  }
  if (user?.role === "Admin" || user?.role === "Super Admin") {
    return <AdminDashboard data={data} refetch={refetch} />;
  }
  return (
    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
      Your account role is not recognized. Please contact an administrator.
    </div>
  );
}
