import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function PUT(request, context) {
  const { errorResponse } = await requireApiAuth(request, "notices");
  if (errorResponse) return errorResponse;

  try {
    const { id } = await context.params;
    const body = await request.json();
    const updated = await repo.updateById("notices", id, body);
    if (!updated) {
      return NextResponse.json({ error: "Notice not found" }, { status: 404 });
    }
    return NextResponse.json({ notice: updated, message: "Notice updated successfully" });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update notice" }, { status: 500 });
  }
}

export async function DELETE(request, context) {
  const { errorResponse } = await requireApiAuth(request, "notices");
  if (errorResponse) return errorResponse;

  const { id } = await context.params;
  const deleted = await repo.deleteById("notices", id);
  if (!deleted) {
    return NextResponse.json({ error: "Notice not found" }, { status: 404 });
  }
  return NextResponse.json({ message: "Notice deleted" });
}
