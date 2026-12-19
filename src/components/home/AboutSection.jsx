import { Layers, ShieldCheck, Zap } from "lucide-react";

const PILLARS = [
  {
    icon: Layers,
    title: "Centralized Records",
    description:
      "Unify classes, subjects, examinations, and transcripts in a single structured workflow.",
  },
  {
    icon: Zap,
    title: "Automated Grading",
    description:
      "Eliminate manual calculation errors with configurable GPA bands and instant pass/fail evaluation.",
  },
  {
    icon: ShieldCheck,
    title: "Built for Security",
    description:
      "Protected with hashed passwords, HTTP-only JWT sessions, and strict role-based authorization.",
  },
];

export function AboutSection() {
  return (
    <section
      id="about"
      className="border-t border-slate-100 bg-slate-50/70 py-20 sm:py-24 dark:border-slate-900 dark:bg-slate-900/40"
    >
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <div className="lg:col-span-6">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            About the Platform
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Making Academic Management Simpler
          </h2>
          <p className="mt-4 text-base leading-relaxed text-slate-600 dark:text-slate-400">
            Our Result Management System is designed to simplify academic administration
            by bringing student information, examination management, grading, and results
            into one centralized platform.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3 lg:col-span-6 lg:grid-cols-1">
          {PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="flex items-start gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
