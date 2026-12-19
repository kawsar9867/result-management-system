export const ROLES = ["Super Admin", "Admin", "Teacher", "Student"];

export const ROLE_NAV_ACCESS = {
  "Super Admin": [
    "/dashboard",
    "/dashboard/students",
    "/dashboard/teachers",
    "/dashboard/classes",
    "/dashboard/subjects",
    "/dashboard/examinations",
    "/dashboard/results",
    "/dashboard/grades",
    "/dashboard/reports",
    "/dashboard/settings",
    "/dashboard/courses",
    "/dashboard/attendance",
    "/dashboard/payments",
    "/dashboard/notices",
  ],
  Admin: [
    "/dashboard",
    "/dashboard/students",
    "/dashboard/teachers",
    "/dashboard/classes",
    "/dashboard/subjects",
    "/dashboard/examinations",
    "/dashboard/results",
    "/dashboard/grades",
    "/dashboard/reports",
    "/dashboard/settings",
    "/dashboard/courses",
    "/dashboard/attendance",
    "/dashboard/payments",
    "/dashboard/notices",
  ],
  Teacher: [
    "/dashboard",
    "/dashboard/students",
    "/dashboard/classes",
    "/dashboard/subjects",
    "/dashboard/examinations",
    "/dashboard/results",
    "/dashboard/reports",
    "/dashboard/settings",
    "/dashboard/attendance",
    "/dashboard/notices",
  ],
  Student: [
    "/dashboard",
    "/dashboard/results",
    "/dashboard/examinations",
    "/dashboard/subjects",
    "/dashboard/settings",
    "/dashboard/notices",
  ],
};

export const WRITE_PERMISSIONS = {
  students: ["Super Admin", "Admin"],
  teachers: ["Super Admin", "Admin"],
  courses: ["Super Admin", "Admin"],
  subjects: ["Super Admin", "Admin"],
  classes: ["Super Admin", "Admin"],
  grades: ["Super Admin", "Admin"],
  attendance: ["Super Admin", "Admin", "Teacher"],
  examinations: ["Super Admin", "Admin", "Teacher"],
  results: ["Super Admin", "Admin", "Teacher"],
  publishResults: ["Super Admin", "Admin"],
  payments: ["Super Admin", "Admin"],
  notices: ["Super Admin", "Admin", "Teacher"],
  institutionSettings: ["Super Admin", "Admin"],
  users: ["Super Admin", "Admin"],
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
