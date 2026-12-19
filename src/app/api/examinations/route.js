import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const exams = await repo.findAll("examinations", {}, { startDate: -1 });
    return NextResponse.json({ examinations: exams });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load examinations" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiAuth(request, "examinations");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const title = String(body.title || "").trim();
    const className = String(body.className || "").trim();
    const startDate = String(body.startDate || "").trim();
    const endDate = String(body.endDate || "").trim();

    if (!title || !className || !startDate || !endDate) {
      return NextResponse.json(
        { error: "Title, class, start date, and end date are required" },
        { status: 400 }
      );
    }

    const created = await repo.create("examinations", {
      title,
      examType: body.examType || "Midterm",
      className,
      section: body.section || "All",
      academicYear: body.academicYear || "2026-2027",
      startDate,
      endDate,
      status: body.status || "Scheduled",
      subjects: Array.isArray(body.subjects) ? body.subjects : [],
    });

    await repo.logActivity({
      type: "result",
      title: `Examination created: ${created.title}`,
      description: `Scheduled for ${created.className} (${created.startDate} to ${created.endDate}).`,
      actor: user.name,
    });

    return NextResponse.json(
      { examination: created, message: "Examination created successfully" },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to create examination" }, { status: 500 });
  }
}
