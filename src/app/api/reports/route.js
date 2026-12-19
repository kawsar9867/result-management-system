import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const classFilter = searchParams.get("className") || "All";

    const [students, teachers, attendance, results, payments] = await Promise.all([
      repo.findAll("students"),
      repo.findAll("teachers"),
      repo.findAll("attendance", {}, { date: 1 }),
      repo.findAll("results"),
      repo.findAll("payments"),
    ]);

    const filteredStudents =
      classFilter === "All" ? students : students.filter((s) => s.className === classFilter);
    const filteredResults =
      classFilter === "All" ? results : results.filter((r) => r.className === classFilter);
    const filteredPayments =
      classFilter === "All" ? payments : payments.filter((p) => p.className === classFilter);
    const filteredAttendance =
      classFilter === "All" ? attendance : attendance.filter((a) => a.className === classFilter);

    // Enrollment by class & gender
    const enrollmentByClass = {};
    filteredStudents.forEach((s) => {
      if (!enrollmentByClass[s.className]) {
        enrollmentByClass[s.className] = { className: s.className, Male: 0, Female: 0, Total: 0 };
      }
      if (s.gender === "Female") enrollmentByClass[s.className].Female += 1;
      else enrollmentByClass[s.className].Male += 1;
      enrollmentByClass[s.className].Total += 1;
    });

    // Attendance trend
    const attendanceReport = filteredAttendance.slice(-7).map((sheet) => {
      const total = (sheet.records || []).length;
      const present = (sheet.records || []).filter((r) => r.status === "Present").length;
      const absent = (sheet.records || []).filter((r) => r.status === "Absent").length;
      const late = (sheet.records || []).filter((r) => r.status === "Late").length;
      return {
        date: sheet.date.slice(5),
        className: sheet.className,
        present,
        absent,
        late,
        rate: total > 0 ? Math.round(((present + late) / total) * 100) : 0,
      };
    });

    // Results grade distribution
    const gradeCounts = { "A+": 0, A: 0, "B+": 0, B: 0, "C+": 0, C: 0, D: 0, F: 0 };
    filteredResults.forEach((r) => {
      if (gradeCounts[r.overallGrade] !== undefined) {
        gradeCounts[r.overallGrade] += 1;
      }
    });
    const examReport = Object.entries(gradeCounts).map(([grade, count]) => ({ grade, count }));

    // Fees collection by feeType
    const feeByType = {};
    filteredPayments.forEach((p) => {
      if (!feeByType[p.feeType]) {
        feeByType[p.feeType] = { feeType: p.feeType, collected: 0, pending: 0 };
      }
      feeByType[p.feeType].collected += Number(p.paidAmount || 0);
      feeByType[p.feeType].pending += Math.max(
        0,
        Number(p.amount || 0) - Number(p.paidAmount || 0)
      );
    });

    // Teacher performance
    const teacherReport = teachers.map((t) => ({
      name: t.fullName.replace(/^(Prof\.|Dr\.)\s+/, ""),
      fullName: t.fullName,
      score: Number(t.performanceScore || 90),
      experienceYears: Number(t.experienceYears || 1),
      classesCount: (t.assignedClasses || []).length,
      subjects: (t.subjects || []).join(", "),
      status: t.status,
    }));

    return NextResponse.json({
      enrollmentReport: Object.values(enrollmentByClass),
      attendanceReport,
      examReport,
      feeReport: Object.values(feeByType),
      teacherReport,
      summary: {
        studentCount: filteredStudents.length,
        avgPercentage:
          filteredResults.length > 0
            ? Number(
                (
                  filteredResults.reduce((s, r) => s + Number(r.percentage || 0), 0) /
                  filteredResults.length
                ).toFixed(1)
              )
            : 0,
        totalCollected: filteredPayments.reduce((s, p) => s + Number(p.paidAmount || 0), 0),
        totalPending: filteredPayments.reduce(
          (s, p) => s + Math.max(0, Number(p.amount || 0) - Number(p.paidAmount || 0)),
          0
        ),
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to generate reports" }, { status: 500 });
  }
}
