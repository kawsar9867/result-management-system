import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function PUT(request, context) {
  const { errorResponse } = await requireApiAuth(request, "classes");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    if (typeof body.sections === "string") {
      body.sections = body.sections
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (typeof body.subjects === "string") {
      body.subjects = body.subjects
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
    if (body.classTeacherId) {
      const t = await repo.findById("teachers", body.classTeacherId);
      if (t) body.classTeacherName = t.fullName;
    }

    const updated = await repo.updateById("classes", id, body);
    if (!updated) {
      return NextResponse.json({ error: "Class not found" }, { status: 404 });
    }
    return NextResponse.json({ classItem: updated, message: "Class updated successfully" });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update class" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const { errorResponse } = await requireApiAuth(request, "classes");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const deleted = await repo.deleteById("classes", id);
  if (!deleted) {
    return NextResponse.json({ error: "Class not found" }, { status: 404 });
  }
  return NextResponse.json({ message: "Class deleted successfully" });
}
