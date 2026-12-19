import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";
import { computeOverallResult } from "@/utils/grades";

export async function PUT(request, context) {
  const { user, errorResponse } = await requireApiAuth(request, "results");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();

    let payload = { ...body };
    if (Array.isArray(body.marks)) {
      payload = { ...payload, ...computeOverallResult(body.marks) };
    }

    const updated = await repo.updateById("results", id, payload);
    if (!updated) {
      return NextResponse.json({ error: "Result not found" }, { status: 404 });
    }

    if (typeof body.published === "boolean") {
      await repo.logActivity({
        type: "result",
        title: body.published
          ? `Result published for ${updated.studentName}`
          : `Result unpublished for ${updated.studentName}`,
        description: `${updated.examTitle} (${updated.overallGrade})`,
        actor: user.name,
      });
    }

    return NextResponse.json({ result: updated, message: "Result updated successfully" });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update result" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const { errorResponse } = await requireApiAuth(request, "results");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const deleted = await repo.deleteById("results", id);
  if (!deleted) {
    return NextResponse.json({ error: "Result not found" }, { status: 404 });
  }
  return NextResponse.json({ message: "Result deleted" });
}
