import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";
import { computeOverallResult } from "@/utils/grades";

export async function GET(request) {
  const { user, errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const examId = searchParams.get("examId") || "";
    const className = searchParams.get("className") || "";
    const search = (searchParams.get("search") || "").trim().toLowerCase();

    let results = await repo.findAll("results", {}, { createdAt: -1 });

    // Students only view published results
    if (user.role === "Student") {
      results = results.filter((r) => r.published);
    }

    if (examId && examId !== "All") {
      results = results.filter((r) => r.examId === examId);
    }
    if (className && className !== "All") {
      results = results.filter((r) => r.className === className);
    }
    if (search) {
      results = results.filter(
        (r) =>
          r.studentName?.toLowerCase().includes(search) ||
          r.studentCode?.toLowerCase().includes(search) ||
          r.examTitle?.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ results });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load results" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiAuth(request, "results");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { examId, studentId, marks } = body;

    if (!examId || !studentId || !Array.isArray(marks) || marks.length === 0) {
      return NextResponse.json(
        { error: "Examination, student, and subject marks are required" },
        { status: 400 }
      );
    }

    const [exam, student] = await Promise.all([
      repo.findById("examinations", examId),
      repo.findById("students", studentId),
    ]);

    if (!exam || !student) {
      return NextResponse.json({ error: "Examination or student not found" }, { status: 404 });
    }

    const computed = computeOverallResult(marks);
    const existing = await repo.findOne("results", { examId, studentId });

    let saved;
    if (existing) {
      saved = await repo.updateById("results", existing._id, {
        ...computed,
        published: Boolean(body.published ?? existing.published),
      });
    } else {
      saved = await repo.create("results", {
        examId: exam._id,
        examTitle: exam.title,
        studentId: student._id,
        studentCode: student.studentId,
        studentName: student.fullName,
        className: student.className,
        section: student.section,
        rollNumber: student.rollNumber,
        ...computed,
        published: Boolean(body.published),
      });
    }

    await repo.logActivity({
      type: "result",
      title: `Result recorded for ${student.fullName}`,
      description: `${exam.title}: ${computed.percentage}% (${computed.overallGrade}, GPA ${computed.gpa}).`,
      actor: user.name,
    });

    return NextResponse.json({ result: saved, message: "Marks saved & graded successfully" }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to save result" }, { status: 500 });
  }
}
