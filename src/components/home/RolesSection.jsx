import { Check, GraduationCap, ShieldCheck, UserCheck } from "lucide-react";

const ROLES = [
  {
    name: "Admin",
    subtitle: "Full Institutional Control",
    icon: ShieldCheck,
    accent: "from-indigo-600 to-blue-600",
    checkColor: "text-indigo-600 dark:text-indigo-400",
    badge: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
    items: [
      "Manage students and teachers.",
      "Manage classes and subjects.",
      "Create examinations.",
      "Manage and publish results.",
      "View analytics and reports.",
    ],
  },
  {
    name: "Teacher",
    subtitle: "Classroom & Assessment Workspace",
    icon: UserCheck,
    accent: "from-blue-600 to-sky-500",
    checkColor: "text-blue-600 dark:text-blue-400",
    badge: "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300",
    items: [
      "Access assigned classes.",
      "Enter examination marks.",
      "Manage permitted results.",
      "View academic performance.",
    ],
  },
  {
    name: "Student",
    subtitle: "Personal Academic Portal",
    icon: GraduationCap,
    accent: "from-violet-600 to-indigo-600",
    checkColor: "text-violet-600 dark:text-violet-400",
    badge: "bg-violet-50 text-violet-700 dark:bg-violet-950/60 dark:text-violet-300",
    items: [
      "View personal academic profile.",
      "View published examination results.",
      "Check subject-wise marks and GPA.",
      "Download result sheets.",
    ],
  },
];

export function RolesSection() {
  return (
    <section className="border-t border-slate-100 bg-slate-50/70 py-20 sm:py-24 dark:border-slate-900 dark:bg-slate-900/40">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-indigo-600 dark:text-indigo-400">
            Role-Based Access
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl dark:text-white">
            Dedicated Dashboards for Every Role
          </h2>
          <p className="mt-3 text-base text-slate-600 dark:text-slate-400">
            Strict role-based authorization ensures every user sees only the tools and
            academic records they are permitted to access.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {ROLES.map((role) => {
            const Icon = role.icon;
            return (
              <div
                key={role.name}
                className="flex flex-col rounded-2xl border border-slate-200/80 bg-white p-7 shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-800"
              >
                <div className="mb-5 flex items-center justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-md ${role.accent}`}
                  >
                    <Icon className="h-6 w-6" />
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-semibold ${role.badge}`}>
                    {role.name}
                  </span>
                </div>

                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {role.name}
                </h3>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {role.subtitle}
                </p>

                <ul className="mt-6 space-y-3 border-t border-slate-100 pt-5 dark:border-slate-800">
                  {role.items.map((item) => (
                    <li
                      key={item}
                      className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300"
                    >
                      <Check className={`mt-0.5 h-4 w-4 shrink-0 ${role.checkColor}`} />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
