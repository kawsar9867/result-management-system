export const ROLES = ["Super Admin", "Admin", "Teacher", "Student"];

export const ROLE_NAV_ACCESS = {
  "Super Admin": [
    "/dashboard",
    "/dashboard/students",
    "/dashboard/teachers",
    "/dashboard/courses",
    "/dashboard/classes",
    "/dashboard/attendance",
    "/dashboard/examinations",
    "/dashboard/results",
    "/dashboard/payments",
    "/dashboard/notices",
    "/dashboard/reports",
    "/dashboard/settings",
  ],
  Admin: [
    "/dashboard",
    "/dashboard/students",
    "/dashboard/teachers",
    "/dashboard/courses",
    "/dashboard/classes",
    "/dashboard/attendance",
    "/dashboard/examinations",
    "/dashboard/results",
    "/dashboard/payments",
    "/dashboard/notices",
    "/dashboard/reports",
    "/dashboard/settings",
  ],
  Teacher: [
    "/dashboard",
    "/dashboard/students",
    "/dashboard/courses",
    "/dashboard/classes",
    "/dashboard/attendance",
    "/dashboard/examinations",
    "/dashboard/results",
    "/dashboard/notices",
    "/dashboard/reports",
    "/dashboard/settings",
  ],
  Student: [
    "/dashboard",
    "/dashboard/courses",
    "/dashboard/attendance",
    "/dashboard/examinations",
    "/dashboard/results",
    "/dashboard/payments",
    "/dashboard/notices",
    "/dashboard/settings",
  ],
};

export const WRITE_PERMISSIONS = {
  students: ["Super Admin", "Admin"],
  teachers: ["Super Admin", "Admin"],
  courses: ["Super Admin", "Admin"],
  classes: ["Super Admin", "Admin"],
  attendance: ["Super Admin", "Admin", "Teacher"],
  examinations: ["Super Admin", "Admin", "Teacher"],
  results: ["Super Admin", "Admin", "Teacher"],
  payments: ["Super Admin", "Admin"],
  notices: ["Super Admin", "Admin", "Teacher"],
  institutionSettings: ["Super Admin", "Admin"],
};

export function canWrite(role, resource) {
  const allowed = WRITE_PERMISSIONS[resource] || [];
  return allowed.includes(role);
}

export function canAccessRoute(role, pathname) {
  const allowed = ROLE_NAV_ACCESS[role] || ROLE_NAV_ACCESS.Student;
  if (pathname === "/dashboard") return true;
  return allowed.some((route) => route !== "/dashboard" && pathname.startsWith(route));
}
