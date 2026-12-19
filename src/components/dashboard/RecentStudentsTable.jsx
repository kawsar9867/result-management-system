"use client";

import Link from "next/link";
import { ArrowRight, Eye } from "lucide-react";
import { Avatar } from "@heroui/react";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { resolveAssetUrl } from "@/lib/api";

export function RecentStudentsTable({ students = [] }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Recent Students
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Latest enrolled student records
          </p>
        </div>
        <Link
          href="/dashboard/students"
          className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 dark:bg-blue-950/60 dark:text-blue-300"
        >
          View All
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[620px] text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200/80 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <th className="pb-3 pr-3">Student ID</th>
              <th className="pb-3 pr-3">Student Name</th>
              <th className="pb-3 pr-3">Email</th>
              <th className="pb-3 pr-3">Class</th>
              <th className="pb-3 pr-3">Gender</th>
              <th className="pb-3 pr-3">Status</th>
              <th className="pb-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {students.map((stu) => {
              const initials = stu.fullName
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("");
              return (
                <tr
                  key={stu._id}
                  className="transition-colors hover:bg-slate-50/70 dark:hover:bg-slate-800/40"
                >
                  <td className="py-3 pr-3 font-mono text-xs font-semibold text-blue-600 dark:text-blue-400">
                    {stu.studentId}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar size="sm" color="accent">
                        {stu.profileImage && (
                          <Avatar.Image src={resolveAssetUrl(stu.profileImage)} alt={stu.fullName} />
                        )}
                        <Avatar.Fallback>{initials}</Avatar.Fallback>
                      </Avatar>
                      <span className="font-medium text-slate-900 dark:text-white">
                        {stu.fullName}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 pr-3 text-xs text-slate-500 dark:text-slate-400">
                    {stu.email}
                  </td>
                  <td className="py-3 pr-3 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {stu.className} - {stu.section}
                  </td>
                  <td className="py-3 pr-3 text-xs text-slate-600 dark:text-slate-300">
                    {stu.gender}
                  </td>
                  <td className="py-3 pr-3">
                    <StatusBadge status={stu.status} />
                  </td>
                  <td className="py-3 text-right">
                    <Link
                      href={`/dashboard/students?view=${stu._id}`}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Details
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
