import {
  Award,
  BarChart3,
  FileSpreadsheet,
  FileText,
  Scale,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";

const FEATURES = [
  {
    icon: Users,
    title: "Student Management",
    description: "Manage student profiles and academic information.",
    tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400",
  },
  {
    icon: UserCheck,
    title: "Teacher Management",
    description: "Organize teachers and assigned classes.",
    tone: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
  },
  {
    icon: FileSpreadsheet,
    title: "Examination Management",
    description: "Create and manage examinations.",
    tone: "bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-400",
  },
  {
    icon: Award,
    title: "Result Management",
    description: "Enter marks, calculate grades, and publish results.",
    tone: "bg-violet-50 text-violet-600 dark:bg-violet-950/60 dark:text-violet-400",
  },
  {
    icon: Scale,
    title: "Grade & GPA Calculation",
    description: "Calculate grades and GPA using configurable grading rules.",
    tone: "bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400",
  },
  {
    icon: BarChart3,
    title: "Performance Analytics",
    description: "Monitor student performance with useful statistics.",
    tone: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400",
  },
  {
    icon: ShieldCheck,
    title: "Secure Authentication",
    description: "Protect accounts with secure authentication and role-based permissions.",
    tone: "bg-amber-50 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400",
  },
  {
    icon: FileText,
    title: "Result Reports",
    description: "Generate and download professional result sheets.",
    tone: "bg-blue-50 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400",
  },
];

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="border-t border-slate-100 bg-slate-50/70 py-20 sm:py-24 dark:border-slate-900 dark:bg-slate-900/40"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Platform Features
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Everything You Need to Manage Academic Results
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Built for schools, colleges, and institutions seeking accuracy, clarity, and
            role-aware collaboration across every examination cycle.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div
                key={feature.title}
                className="group rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-800"
              >
                <div
                  className={`mb-4 flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-105 ${feature.tone}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
