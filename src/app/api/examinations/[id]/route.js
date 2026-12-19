import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function PUT(request, context) {
  const { errorResponse } = await requireApiAuth(request, "examinations");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await repo.updateById("examinations", id, body);
    if (!updated) {
      return NextResponse.json({ error: "Examination not found" }, { status: 404 });
    }
    return NextResponse.json({ examination: updated, message: "Examination updated" });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update examination" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const { errorResponse } = await requireApiAuth(request, "examinations");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const deleted = await repo.deleteById("examinations", id);
  if (!deleted) {
    return NextResponse.json({ error: "Examination not found" }, { status: 404 });
  }
  return NextResponse.json({ message: "Examination deleted" });
}
