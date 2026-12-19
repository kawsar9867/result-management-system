import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const [classes, students] = await Promise.all([
      repo.findAll("classes", {}, { gradeLevel: 1 }),
      repo.findAll("students"),
    ]);

    const enriched = classes.map((cls) => ({
      ...cls,
      studentCount: students.filter((s) => s.className === cls.name).length,
    }));

    return NextResponse.json({ classes: enriched });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load classes" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiAuth(request, "classes");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ error: "Class name is required" }, { status: 400 });
    }

    let classTeacherName = body.classTeacherName || "";
    if (body.classTeacherId && !classTeacherName) {
      const t = await repo.findById("teachers", body.classTeacherId);
      if (t) classTeacherName = t.fullName;
    }

    const created = await repo.create("classes", {
      name,
      gradeLevel: Number(body.gradeLevel || 10),
      sections: Array.isArray(body.sections)
        ? body.sections
        : String(body.sections || "A, B")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
      classTeacherId: body.classTeacherId || "",
      classTeacherName,
      roomNumber: body.roomNumber || "",
      capacity: Number(body.capacity || 50),
      academicYear: body.academicYear || "2026-2027",
      subjects: Array.isArray(body.subjects)
        ? body.subjects
        : String(body.subjects || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
    });

    await repo.logActivity({
      type: "course",
      title: `Class created: ${created.name}`,
      description: `Sections ${created.sections.join(", ")} added.`,
      actor: user.name,
    });

    return NextResponse.json({ classItem: created, message: "Class created successfully" }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to create class" }, { status: 500 });
  }
}
