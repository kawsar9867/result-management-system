const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const Course = require("../models/Course");
const Subject = require("../models/Subject");
const ClassSection = require("../models/ClassSection");
const Examination = require("../models/Examination");
const Result = require("../models/Result");
const Attendance = require("../models/Attendance");
const Payment = require("../models/Payment");
const Activity = require("../models/Activity");
const Notice = require("../models/Notice");
const { sendSuccess, asyncHandler } = require("../utils/apiResponse");
const { resolveLinkedStudent, resolveLinkedTeacher } = require("../middleware/authMiddleware");

// GET /api/dashboard/stats and GET /api/dashboard
const getDashboardStats = asyncHandler(async (req, res) => {
  const role = req.user.role;

  // --- STUDENT DASHBOARD ---
  if (role === "Student") {
    const linked = await resolveLinkedStudent(req.user);
    const notices = await Notice.find({ audience: { $in: ["All", "Students"] } })
      .sort({ isPinned: -1, publishDate: -1 })
      .limit(4);

    if (!linked) {
      const payload = {
        role,
        profile: null,
        stats: {
          totalPublishedResults: 0,
          currentGpa: 0,
          overallPercentage: 0,
          passedSubjects: 0,
          failedSubjects: 0,
          latestGrade: "—",
        },
        latestResult: null,
        resultHistory: [],
        subjectMarks: [],
        notices: notices.map((n) => n.toJSON()),
      };
      return sendSuccess(res, 200, "Student dashboard loaded", payload, payload);
    }

    const publishedResults = await Result.find({
      published: true,
      $or: [{ studentId: String(linked._id) }, { studentCode: linked.studentId }],
    }).sort({ publishedAt: -1, createdAt: -1 });

    const history = publishedResults.map((r) => r.toJSON());
    const latestResult = history[0] || null;
    const avgPct =
      history.length > 0
        ? Number(
            (history.reduce((s, r) => s + Number(r.percentage || 0), 0) / history.length).toFixed(1)
          )
        : 0;
    const avgGpa =
      history.length > 0
        ? Number((history.reduce((s, r) => s + Number(r.gpa || 0), 0) / history.length).toFixed(2))
        : 0;

    let passedSubjects = 0;
    let failedSubjects = 0;
    if (latestResult?.marks) {
      latestResult.marks.forEach((m) => {
        if (m.isPass === false || m.grade === "F") failedSubjects += 1;
        else passedSubjects += 1;
      });
    }

    const payload = {
      role,
      profile: linked.toJSON(),
      stats: {
        totalPublishedResults: history.length,
        currentGpa: latestResult ? Number(latestResult.gpa || 0) : avgGpa,
        averageGpa: avgGpa,
        overallPercentage: avgPct,
        latestGrade: latestResult?.overallGrade || "—",
        passedSubjects,
        failedSubjects,
      },
      latestResult,
      subjectMarks: latestResult?.marks || [],
      resultHistory: history,
      notices: notices.map((n) => n.toJSON()),
    };

    return sendSuccess(res, 200, "Student dashboard loaded", payload, payload);
  }

  // --- TEACHER DASHBOARD ---
  if (role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    const assignedClasses = teacher?.assignedClasses || [];
    const classFilter = assignedClasses.length > 0 ? { className: { $in: assignedClasses } } : {};

    const [assignedSubjectsDocs, totalStudents, upcomingExamsDocs, recentResultsDocs, notices] =
      await Promise.all([
        Subject.find(
          teacher
            ? { $or: [{ teacherId: String(teacher._id) }, ... (assignedClasses.length ? [{ className: { $in: assignedClasses } }] : [])] }
            : {}
        ).sort({ className: 1, name: 1 }),
        Student.countDocuments(classFilter),
        Examination.find({ ...classFilter, status: { $in: ["Scheduled", "Ongoing"] } })
          .sort({ startDate: 1 })
          .limit(6),
        Result.find(classFilter).sort({ createdAt: -1 }).limit(8),
        Notice.find({ audience: { $in: ["All", "Teachers", "Staff"] } })
          .sort({ isPinned: -1, publishDate: -1 })
          .limit(4),
      ]);

    const allExamsCount = await Examination.countDocuments(classFilter);
    const unpublishedResults = await Result.countDocuments({ ...classFilter, published: false });
    const publishedResults = await Result.countDocuments({ ...classFilter, published: true });

    const payload = {
      role,
      teacherProfile: teacher ? teacher.toJSON() : null,
      stats: {
        assignedClassesCount: assignedClasses.length || 0,
        assignedSubjectsCount: assignedSubjectsDocs.length,
        totalStudents,
        upcomingExamsCount: upcomingExamsDocs.length,
        pendingMarksEntry: Math.max(0, totalStudents * Math.max(1, upcomingExamsDocs.length) - (publishedResults + unpublishedResults)),
        unpublishedResults,
        publishedResults,
        totalExaminations: allExamsCount,
      },
      assignedClasses,
      assignedSubjects: assignedSubjectsDocs.map((s) => s.toJSON()),
      upcomingExams: upcomingExamsDocs.map((e) => e.toJSON()),
      recentResults: recentResultsDocs.map((r) => r.toJSON()),
      notices: notices.map((n) => n.toJSON()),
    };

    return sendSuccess(res, 200, "Teacher dashboard loaded", payload, payload);
  }

  // --- ADMIN / SUPER ADMIN DASHBOARD ---
  const [
    totalStudents,
    totalTeachers,
    totalClasses,
    totalSubjects,
    totalCourses,
    totalExaminations,
    publishedResults,
    pendingResults,
    paymentTotals,
    classCountsAgg,
    gradeCountsAgg,
    classPerfAgg,
    recentAttendance,
    recentActivities,
    recentStudents,
    pinnedNotices,
  ] = await Promise.all([
    Student.countDocuments(),
    Teacher.countDocuments(),
    ClassSection.countDocuments(),
    Subject.countDocuments(),
    Course.countDocuments(),
    Examination.countDocuments(),
    Result.countDocuments({ published: true }),
    Result.countDocuments({ published: false }),
    Payment.aggregate([
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: "$paidAmount" },
          pendingFees: { $sum: { $max: [{ $subtract: ["$amount", "$paidAmount"] }, 0] } },
        },
      },
    ]),
    Student.aggregate([
      { $group: { _id: "$className", value: { $sum: 1 } } },
      { $sort: { _id: 1 } },
    ]),
    Result.aggregate([
      { $group: { _id: "$overallGrade", count: { $sum: 1 } } },
    ]),
    Result.aggregate([
      {
        $group: {
          _id: "$className",
          avgPercentage: { $avg: "$percentage" },
          avgGpa: { $avg: "$gpa" },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    Attendance.find().sort({ date: -1 }).limit(30),
    Activity.find().sort({ timestamp: -1 }).limit(8),
    Student.find().sort({ createdAt: -1 }).limit(6),
    Notice.find().sort({ isPinned: -1, publishDate: -1 }).limit(4),
  ]);

  const totalRevenue = Number(paymentTotals[0]?.totalRevenue || 0);
  const pendingFees = Number(paymentTotals[0]?.pendingFees || 0);

  const byDate = {};
  let totalAttendanceMarks = 0;
  let totalPresentOrLate = 0;
  recentAttendance.forEach((sheet) => {
    if (!byDate[sheet.date]) byDate[sheet.date] = { present: 0, total: 0 };
    (sheet.records || []).forEach((rec) => {
      totalAttendanceMarks += 1;
      byDate[sheet.date].total += 1;
      if (rec.status === "Present" || rec.status === "Late") {
        totalPresentOrLate += 1;
        byDate[sheet.date].present += 1;
      }
    });
  });

  const attendanceChart = Object.entries(byDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-7)
    .map(([date, s]) => ({
      date: date.slice(5),
      rate: s.total > 0 ? Math.round((s.present / s.total) * 100) : 0,
      present: s.present,
    }));

  const gradeOrder = ["A+", "A", "A-", "B", "C", "D", "F"];
  const gradeMap = {};
  gradeCountsAgg.forEach((g) => {
    gradeMap[g._id] = g.count;
  });
  const gradeDistribution = gradeOrder.map((grade) => ({
    grade,
    count: gradeMap[grade] || 0,
  }));

  const classPerformanceChart = classPerfAgg.map((row) => ({
    className: row._id,
    avgPercentage: Number((row.avgPercentage || 0).toFixed(1)),
    avgGpa: Number((row.avgGpa || 0).toFixed(2)),
    resultsCount: row.count,
  }));

  const classDistribution = classCountsAgg.map((row) => ({
    name: row._id || "Unassigned",
    value: row.value,
  }));

  const payload = {
    role,
    stats: {
      totalStudents,
      totalTeachers,
      totalClasses,
      totalSubjects,
      totalCourses,
      totalExaminations,
      publishedResults,
      pendingResults,
      totalAttendance: totalAttendanceMarks,
      attendanceRate:
        totalAttendanceMarks > 0
          ? Number(((totalPresentOrLate / totalAttendanceMarks) * 100).toFixed(1))
          : 0,
      totalRevenue,
      pendingFees,
    },
    charts: {
      gradeDistribution,
      classPerformanceChart,
      classDistribution,
      attendanceChart,
    },
    recentActivities: recentActivities.map((a) => a.toJSON()),
    recentStudents: recentStudents.map((s) => s.toJSON()),
    pinnedNotices: pinnedNotices.map((n) => n.toJSON()),
  };

  return sendSuccess(res, 200, "Dashboard statistics fetched successfully", payload, payload);
});

module.exports = {
  getDashboardStats,
};
