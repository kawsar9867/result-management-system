"use client";

import Link from "next/link";
import {
  AlertCircle,
  BookOpen,
  DollarSign,
  Layers,
  Plus,
  RefreshCw,
  UserCheck,
  Users,
} from "lucide-react";
import { Button } from "@heroui/react";
import { useAuth } from "@/context/AuthContext";
import { useFetch } from "@/hooks/useFetch";
import { PageHeader } from "@/components/shared/PageHeader";
import { StatCard } from "@/components/shared/StatCard";
import { DashboardSkeleton } from "@/components/shared/LoadingSkeleton";
import { DashboardCharts } from "@/components/dashboard/DashboardCharts";
import { RecentActivities } from "@/components/dashboard/RecentActivities";
import { RecentStudentsTable } from "@/components/dashboard/RecentStudentsTable";

export default function DashboardOverviewPage() {
  const { user } = useAuth();
  const { data, loading, error, refetch } = useFetch("/api/dashboard");

  const stats = data?.stats || {};

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome back, ${user?.name?.split(" ")[0] || "Admin"}`}
        description="Here is your live academic, attendance, and financial overview for EduFlow SMS."
        actions={
          <>
            <Button variant="secondary" size="sm" onPress={() => refetch()}>
              <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
              Refresh
            </Button>
            {["Super Admin", "Admin"].includes(user?.role) && (
              <Link href="/dashboard/students?add=1">
                <Button
                  size="sm"
                  className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white"
                >
                  <Plus className="mr-1.5 h-4 w-4" />
                  Add Student
                </Button>
              </Link>
            )}
          </>
        }
      />

      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300">
          {error}
        </div>
      ) : (
        <>
          {/* 6 Statistics Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard
              title="Total Students"
              value={stats.totalStudents ?? 0}
              icon={Users}
              growth="+12.4%"
              trend="up"
              comparison="vs last term"
              tone="blue"
            />
            <StatCard
              title="Total Teachers"
              value={stats.totalTeachers ?? 0}
              icon={UserCheck}
              growth="+4.2%"
              trend="up"
              comparison="active faculty"
              tone="indigo"
            />
            <StatCard
              title="Total Courses"
              value={stats.totalCourses ?? 0}
              icon={BookOpen}
              growth="+8.0%"
              trend="up"
              comparison="this semester"
              tone="violet"
            />
            <StatCard
              title="Total Classes"
              value={stats.totalClasses ?? 0}
              icon={Layers}
              growth="+2"
              trend="up"
              comparison="active grades"
              tone="amber"
            />
            <StatCard
              title="Total Revenue"
              value={`$${Number(stats.totalRevenue || 0).toLocaleString()}`}
              icon={DollarSign}
              growth="+18.6%"
              trend="up"
              comparison="collected fees"
              tone="emerald"
            />
            <StatCard
              title="Pending Fees"
              value={`$${Number(stats.pendingFees || 0).toLocaleString()}`}
              icon={AlertCircle}
              growth="-5.1%"
              trend="down"
              comparison="outstanding dues"
              tone="rose"
            />
          </div>

          {/* 4 Recharts Analytics */}
          <DashboardCharts charts={data?.charts} />

          {/* Recent Students + Activities */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <RecentStudentsTable students={data?.recentStudents || []} />
            </div>
            <div>
              <RecentActivities activities={data?.recentActivities || []} />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
