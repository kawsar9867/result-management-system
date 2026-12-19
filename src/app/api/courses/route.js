import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const className = searchParams.get("className") || "";

    let courses = await repo.findAll("courses", {}, { createdAt: -1 });
    if (search) {
      courses = courses.filter(
        (c) =>
          c.title?.toLowerCase().includes(search) ||
          c.courseCode?.toLowerCase().includes(search) ||
          c.teacherName?.toLowerCase().includes(search)
      );
    }
    if (className && className !== "All") {
      courses = courses.filter((c) => c.className === className);
    }

    return NextResponse.json({ courses });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load courses" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiAuth(request, "courses");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const courseCode = String(body.courseCode || "").trim().toUpperCase();
    const className = String(body.className || "").trim();

    if (!title || !courseCode || !className) {
      return NextResponse.json(
        { error: "Course title, code, and class are required" },
        { status: 400 }
      );
    }

    let teacherName = body.teacherName || "";
    if (body.teacherId && !teacherName) {
      const t = await repo.findById("teachers", body.teacherId);
      if (t) teacherName = t.fullName;
    }

    const created = await repo.create("courses", {
      courseCode,
      title,
      description: body.description || "",
      credits: Number(body.credits || 3),
      department: body.department || "General",
      className,
      teacherId: body.teacherId || "",
      teacherName,
      subjects: Array.isArray(body.subjects)
        ? body.subjects
        : String(body.subjects || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
      enrolledCount: Number(body.enrolledCount || 0),
      status: body.status || "Active",
    });

    await repo.logActivity({
      type: "course",
      title: `Course created: ${created.courseCode} - ${created.title}`,
      description: `Assigned to ${created.className} (${created.teacherName || "Unassigned"}).`,
      actor: user.name,
    });

    return NextResponse.json({ course: created, message: "Course created successfully" }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to create course" }, { status: 500 });
  }
}
