"use client";

import Link from "next/link";
import { ArrowLeft, KeyRound, ShieldAlert } from "lucide-react";

export default function ForgotPasswordPage() {
  return (
    <div className="rounded-3xl border border-slate-200/80 bg-white p-7 shadow-xl shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900 dark:shadow-none">
      <div className="mb-6">
        <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400">
          <KeyRound className="h-5 w-5" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          Password Reset
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Account security requires verified identity before resetting a password.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="space-y-1.5">
          <p className="font-semibold">Contact Your Administrator</p>
          <p className="text-xs leading-relaxed opacity-90">
            Self-service email password reset is not configured yet. To protect your
            account, unverified password resets are disabled. Please ask an institution
            Admin or Super Admin to help restore access, or change your password after
            signing in under <strong>Settings &rarr; Security</strong>.
          </p>
        </div>
      </div>

      <div className="mt-6 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:text-blue-700 dark:text-blue-400"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sign In
        </Link>
      </div>
    </div>
  );
}
