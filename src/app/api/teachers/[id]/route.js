import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request, context) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const teacher = await repo.findById("teachers", id);
  if (!teacher) {
    return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
  }
  return NextResponse.json({ teacher });
}

export async function PUT(request, context) {
  const { user, errorResponse } = await requireApiAuth(request, "teachers");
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
    if (typeof body.assignedClasses === "string") {
      body.assignedClasses = body.assignedClasses
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
    const updated = await repo.updateById("teachers", id, body);
    if (!updated) {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    await repo.logActivity({
      type: "teacher",
      title: `Teacher profile updated: ${updated.fullName}`,
      description: `Updated assignments for ${updated.teacherId}.`,
      actor: user.name,
    });

    return NextResponse.json({ teacher: updated, message: "Teacher updated successfully" });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update teacher" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const { user, errorResponse } = await requireApiAuth(request, "teachers");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const deleted = await repo.deleteById("teachers", id);
  if (!deleted) {
    return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
  }

  await repo.logActivity({
    type: "teacher",
    title: `Teacher profile removed: ${deleted.fullName}`,
    description: `Removed ${deleted.teacherId}.`,
    actor: user.name,
  });

  return NextResponse.json({ message: "Teacher deleted successfully" });
}
