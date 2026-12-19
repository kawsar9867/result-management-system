import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function PUT(request, context) {
  const { user, errorResponse } = await requireApiAuth(request, "courses");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    if (typeof body.subjects === "string") {
      body.subjects = body.subjects
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (body.teacherId) {
      const t = await repo.findById("teachers", body.teacherId);
      if (t) body.teacherName = t.fullName;
    }
    const updated = await repo.updateById("courses", id, body);
    if (!updated) {
      return NextResponse.json({ error: "Course not found" }, { status: 404 });
    }

    await repo.logActivity({
      type: "course",
      title: `Course updated: ${updated.courseCode}`,
      description: `Updated syllabus/assignment for ${updated.title}.`,
      actor: user.name,
    });

    return NextResponse.json({ course: updated, message: "Course updated successfully" });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update course" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const { errorResponse } = await requireApiAuth(request, "courses");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const deleted = await repo.deleteById("courses", id);
  if (!deleted) {
    return NextResponse.json({ error: "Course not found" }, { status: 404 });
  }
  return NextResponse.json({ message: "Course deleted successfully" });
}
