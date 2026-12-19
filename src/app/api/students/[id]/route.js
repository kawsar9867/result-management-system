import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request, context) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const student = await repo.findById("students", id);
  if (!student) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }
  return NextResponse.json({ student });
}

export async function PUT(request, context) {
  const { user, errorResponse } = await requireApiAuth(request, "students");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await repo.updateById("students", id, body);
    if (!updated) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    await repo.logActivity({
      type: "student",
      title: `Student profile updated: ${updated.fullName}`,
      description: `Updated details for ${updated.studentId}.`,
      actor: user.name,
    });

    return NextResponse.json({ student: updated, message: "Student updated successfully" });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update student" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const { user, errorResponse } = await requireApiAuth(request, "students");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const deleted = await repo.deleteById("students", id);
  if (!deleted) {
    return NextResponse.json({ error: "Student not found" }, { status: 404 });
  }

  await repo.logActivity({
    type: "student",
    title: `Student record removed: ${deleted.fullName}`,
    description: `Deleted ${deleted.studentId} from records.`,
    actor: user.name,
  });

  return NextResponse.json({ message: "Student deleted successfully" });
}
