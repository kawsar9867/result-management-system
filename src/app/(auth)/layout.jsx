import { GraduationCap } from "lucide-react";

export default function AuthLayout({ children }) {
  return (
    <div className="relative flex min-h-screen flex-col justify-center bg-gradient-to-br from-slate-50 via-blue-50/40 to-indigo-50/60 px-4 py-10 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950/30">
      <div className="mx-auto mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-600/25">
          <GraduationCap className="h-6 w-6" />
        </div>
        <div>
          <span className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            EduFlow SMS
          </span>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Student & Academic Management Platform
          </p>
        </div>
      </div>
      <div className="mx-auto w-full max-w-md">{children}</div>
    </div>
  );
}
