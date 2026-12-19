import { BookOpenCheck, Eye, LockKeyhole } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Secure Login",
    description: "Users access the system through their authorized accounts.",
    icon: LockKeyhole,
  },
  {
    number: "02",
    title: "Manage Academic Information",
    description: "Admins and teachers manage students, examinations, and results.",
    icon: BookOpenCheck,
  },
  {
    number: "03",
    title: "View Results",
    description:
      "Students access their published academic results and performance reports.",
    icon: Eye,
  },
];

export function HowItWorksSection() {
  return (
    <section className="border-t border-slate-100 bg-white py-20 sm:py-24 dark:border-slate-900 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            How It Works
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            A Clear Three-Step Workflow
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            From secure sign-in to published transcripts, every academic task follows a
            simple, transparent process.
          </p>
        </div>

        <div className="relative mt-14 grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* Desktop Connector Line */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-16 right-16 top-12 hidden h-px bg-gradient-to-r from-indigo-200 via-blue-200 to-indigo-200 md:block dark:from-indigo-900 dark:via-blue-900 dark:to-indigo-900"
          />

          {STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.number}
                className="relative rounded-2xl border border-slate-200/80 bg-white p-7 text-center shadow-xs transition-all duration-200 hover:border-indigo-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-800"
              >
                <div className="relative mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-md shadow-indigo-600/20">
                  <Icon className="h-6 w-6" />
                  <span className="absolute -right-2 -top-2 flex h-6 min-w-6 items-center justify-center rounded-full border-2 border-white bg-slate-900 px-1 text-[10px] font-bold text-white dark:border-slate-900 dark:bg-indigo-400 dark:text-slate-950">
                    {step.number}
                  </span>
                </div>
                <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Step {step.number}
                </p>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900 dark:text-white">
                  {step.title}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {step.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
