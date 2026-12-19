"use client";

import {
  Award,
  BookOpen,
  CalendarCheck,
  CreditCard,
  Megaphone,
  UserPlus,
  Users,
} from "lucide-react";

const ICON_MAP = {
  student: { icon: UserPlus, cls: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400" },
  payment: { icon: CreditCard, cls: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400" },
  attendance: { icon: CalendarCheck, cls: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400" },
  result: { icon: Award, cls: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400" },
  notice: { icon: Megaphone, cls: "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400" },
  teacher: { icon: Users, cls: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400" },
  course: { icon: BookOpen, cls: "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400" },
};

function formatTime(ts) {
  if (!ts) return "Just now";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function RecentActivities({ activities = [] }) {
  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Recent Activities
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Live audit trail across modules
          </p>
        </div>
      </div>

      <div className="space-y-4">
        {activities.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-500">No recent activities yet.</p>
        ) : (
          activities.map((item) => {
            const cfg = ICON_MAP[item.type] || ICON_MAP.student;
            const Icon = cfg.icon;
            return (
              <div key={item._id} className="flex items-start gap-3.5">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${cfg.cls}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    {item.title}
                  </p>
                  {item.description && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">
                      {item.description}
                    </p>
                  )}
                  <p className="mt-1 text-[11px] text-slate-400">
                    {item.actor} • {formatTime(item.timestamp)}
                  </p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
