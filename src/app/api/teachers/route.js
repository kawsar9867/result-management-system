import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const status = searchParams.get("status") || "";

    let teachers = await repo.findAll("teachers", {}, { createdAt: -1 });
    if (search) {
      teachers = teachers.filter(
        (t) =>
          t.fullName?.toLowerCase().includes(search) ||
          t.teacherId?.toLowerCase().includes(search) ||
          t.email?.toLowerCase().includes(search) ||
          t.subjects?.some((s) => s.toLowerCase().includes(search))
      );
    }
    if (status && status !== "All") {
      teachers = teachers.filter((t) => t.status === status);
    }

    return NextResponse.json({ teachers });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load teachers" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiAuth(request, "teachers");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();

    if (!fullName || !email || !phone) {
      return NextResponse.json(
        { error: "Full name, email, and phone are required" },
        { status: 400 }
      );
    }

    const existing = await repo.findAll("teachers");
    const teacherId =
      body.teacherId?.trim() ||
      `TCH-2026-${String(existing.length + 1).padStart(3, "0")}`;

    const created = await repo.create("teachers", {
      teacherId,
      fullName,
      email,
      phone,
      qualification: body.qualification || "",
      specialization: body.specialization || "",
      subjects: Array.isArray(body.subjects)
        ? body.subjects
        : String(body.subjects || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
      assignedClasses: Array.isArray(body.assignedClasses)
        ? body.assignedClasses
        : String(body.assignedClasses || "")
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
      joinDate: body.joinDate || new Date().toISOString().split("T")[0],
      experienceYears: Number(body.experienceYears || 1),
      salary: Number(body.salary || 4500),
      address: body.address || "",
      profileImage: body.profileImage || "",
      status: body.status || "Active",
      performanceScore: Number(body.performanceScore || 92),
    });

    await repo.logActivity({
      type: "teacher",
      title: `New faculty joined: ${created.fullName}`,
      description: `${created.teacherId} assigned to ${created.subjects.join(", ") || "General"}.`,
      actor: user.name,
    });

    return NextResponse.json({ teacher: created, message: "Teacher added successfully" }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to add teacher" }, { status: 500 });
  }
}
