"use client";

import { Suspense, use } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  DollarSign,
  GraduationCap,
  Mail,
  MapPin,
  Phone,
} from "lucide-react";
import { Avatar, Chip, Skeleton } from "@heroui/react";
import { useFetch } from "@/hooks/useFetch";
import { StatusBadge } from "@/components/shared/StatusBadge";

function TeacherDetailContent({ params }) {
  const { id } = use(params);
  const { data, loading, error } = useFetch(`/api/teachers/${id}`);
  const teacher = data?.teacher;

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48 rounded-xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (error || !teacher) {
    return (
      <div className="space-y-4">
        <Link
          href="/dashboard/teachers"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-blue-600 hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Teachers
        </Link>
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          {error || "Teacher not found"}
        </div>
      </div>
    );
  }

  const initials = teacher.fullName
    .replace(/^(Prof\.|Dr\.)\s+/, "")
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("");

  return (
    <div className="space-y-6">
      <Link
        href="/dashboard/teachers"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-600 dark:text-slate-400"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Teachers Directory
      </Link>

      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar size="lg" color="accent">
              <Avatar.Fallback>{initials}</Avatar.Fallback>
            </Avatar>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                  {teacher.fullName}
                </h1>
                <StatusBadge status={teacher.status} />
              </div>
              <p className="mt-1 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                {teacher.teacherId} • {teacher.qualification}
              </p>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                Specialization: {teacher.specialization || "General"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl bg-blue-50 px-4 py-3 dark:bg-blue-950/50">
            <Award className="h-6 w-6 text-blue-600 dark:text-blue-400" />
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Performance Score</p>
              <p className="text-xl font-bold text-blue-700 dark:text-blue-300">
                {teacher.performanceScore || 92}%
              </p>
            </div>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2 lg:grid-cols-4 dark:border-slate-800">
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-950">
            <p className="text-xs text-slate-400">Email</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium">
              <Mail className="h-4 w-4 text-blue-600" />
              {teacher.email}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-950">
            <p className="text-xs text-slate-400">Phone</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium">
              <Phone className="h-4 w-4 text-blue-600" />
              {teacher.phone}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-950">
            <p className="text-xs text-slate-400">Experience & Join Date</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium">
              <Calendar className="h-4 w-4 text-indigo-600" />
              {teacher.experienceYears} yrs • {teacher.joinDate}
            </p>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 dark:bg-slate-950">
            <p className="text-xs text-slate-400">Compensation</p>
            <p className="mt-1 flex items-center gap-2 text-sm font-medium">
              <DollarSign className="h-4 w-4 text-emerald-600" />
              ${Number(teacher.salary || 0).toLocaleString()} / mo
            </p>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <BookOpen className="h-4 w-4 text-blue-600" />
              Assigned Subjects
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {(teacher.subjects || []).map((s) => (
                <Chip key={s} color="accent" variant="soft">
                  <Chip.Label>{s}</Chip.Label>
                </Chip>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 p-4 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
              <GraduationCap className="h-4 w-4 text-indigo-600" />
              Assigned Classes
            </h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {(teacher.assignedClasses || []).map((c) => (
                <Chip key={c} color="default" variant="soft">
                  <Chip.Label>{c}</Chip.Label>
                </Chip>
              ))}
            </div>
          </div>
        </div>

        {teacher.address && (
          <div className="mt-4 flex items-center gap-2 text-sm text-slate-600 dark:text-slate-300">
            <MapPin className="h-4 w-4 text-rose-500" />
            <span>{teacher.address}</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TeacherDetailPage({ params }) {
  return (
    <Suspense
      fallback={
        <div className="space-y-4">
          <Skeleton className="h-10 w-48 rounded-xl" />
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      }
    >
      <TeacherDetailContent params={params} />
    </Suspense>
  );
}
