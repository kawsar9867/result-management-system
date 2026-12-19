const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const Attendance = require("../models/Attendance");
const Result = require("../models/Result");
const Payment = require("../models/Payment");
const { sendSuccess, asyncHandler } = require("../utils/apiResponse");

// GET /api/reports
const getReports = asyncHandler(async (req, res) => {
  const classFilter = String(req.query.className || "All").trim();
  const classQuery = classFilter !== "All" ? { className: classFilter } : {};

  const isAdminUser = ["Super Admin", "Admin"].includes(req.user.role);
  const [students, teachers, attendance, results, payments] = await Promise.all([
    Student.find(classQuery),
    Teacher.find(),
    Attendance.find(classQuery).sort({ date: 1 }),
    Result.find(classQuery),
    isAdminUser ? Payment.find(classQuery) : Promise.resolve([]),
  ]);

  const enrollmentByClass = {};
  students.forEach((s) => {
    if (!enrollmentByClass[s.className]) {
      enrollmentByClass[s.className] = { className: s.className, Male: 0, Female: 0, Total: 0 };
    }
    if (s.gender === "Female") enrollmentByClass[s.className].Female += 1;
    else enrollmentByClass[s.className].Male += 1;
    enrollmentByClass[s.className].Total += 1;
  });

  const attendanceReport = attendance.slice(-7).map((sheet) => {
    const records = sheet.records || [];
    const total = records.length;
    const present = records.filter((r) => r.status === "Present").length;
    const absent = records.filter((r) => r.status === "Absent").length;
    const late = records.filter((r) => r.status === "Late").length;
    return {
      date: sheet.date.slice(5),
      className: sheet.className,
      present,
      absent,
      late,
      rate: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
    };
  });

  const gradeCounts = { "A+": 0, A: 0, "A-": 0, B: 0, C: 0, D: 0, F: 0 };
  results.forEach((r) => {
    if (gradeCounts[r.overallGrade] !== undefined) {
      gradeCounts[r.overallGrade] += 1;
    }
  });
  const examReport = Object.entries(gradeCounts).map(([grade, count]) => ({ grade, count }));

  const feeByType = {};
  if (isAdminUser) {
    payments.forEach((p) => {
      if (!feeByType[p.feeType]) {
        feeByType[p.feeType] = { feeType: p.feeType, collected: 0, pending: 0 };
      }
      feeByType[p.feeType].collected += Number(p.paidAmount || 0);
      feeByType[p.feeType].pending += Math.max(
        0,
        Number(p.amount || 0) - Number(p.paidAmount || 0)
      );
    });
  }

  const teacherReport = teachers.map((t) => ({
    name: t.fullName.replace(/^(Prof\.|Dr\.)\s+/, ""),
    fullName: t.fullName,
    score: Number(t.performanceScore || 90),
    experienceYears: Number(t.experienceYears || 1),
    classesCount: (t.assignedClasses || []).length,
    subjects: (t.subjects || []).join(", "),
    status: t.status,
  }));

  const payload = {
    enrollmentReport: Object.values(enrollmentByClass),
    attendanceReport,
    examReport,
    feeReport: Object.values(feeByType),
    teacherReport,
    summary: {
      studentCount: students.length,
      avgPercentage:
        results.length > 0
          ? Number(
              (
                results.reduce((s, r) => s + Number(r.percentage || 0), 0) / results.length
              ).toFixed(1)
            )
          : 0,
      totalCollected: isAdminUser
        ? payments.reduce((s, p) => s + Number(p.paidAmount || 0), 0)
        : 0,
      totalPending: isAdminUser
        ? payments.reduce(
            (s, p) => s + Math.max(0, Number(p.amount || 0) - Number(p.paidAmount || 0)),
            0
          )
        : 0,
    },
  };

  return sendSuccess(res, 200, "Reports generated successfully", payload, payload);
});

module.exports = {
  getReports,
};
