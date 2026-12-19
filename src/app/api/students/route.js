import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get("search") || "").trim().toLowerCase();
    const className = searchParams.get("className") || "";
    const section = searchParams.get("section") || "";
    const status = searchParams.get("status") || "";
    const page = Math.max(1, Number(searchParams.get("page") || 1));
    const limit = Math.max(1, Math.min(100, Number(searchParams.get("limit") || 10)));

    let students = await repo.findAll("students", {}, { createdAt: -1 });

    if (search) {
      students = students.filter(
        (s) =>
          s.fullName?.toLowerCase().includes(search) ||
          s.studentId?.toLowerCase().includes(search) ||
          s.email?.toLowerCase().includes(search) ||
          s.rollNumber?.toLowerCase().includes(search)
      );
    }
    if (className && className !== "All") {
      students = students.filter((s) => s.className === className);
    }
    if (section && section !== "All") {
      students = students.filter((s) => s.section === section);
    }
    if (status && status !== "All") {
      students = students.filter((s) => s.status === status);
    }

    const total = students.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paginated = students.slice((page - 1) * limit, page * limit);

    return NextResponse.json({
      students: paginated,
      total,
      page,
      limit,
      totalPages,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to fetch students" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiAuth(request, "students");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const phone = String(body.phone || "").trim();
    const className = String(body.className || "").trim();

    if (!fullName || !email || !phone || !className) {
      return NextResponse.json(
        { error: "Full name, email, phone, and class are required" },
        { status: 400 }
      );
    }

    const allStudents = await repo.findAll("students");
    const studentId =
      body.studentId?.trim() ||
      `STU-2026-${String(allStudents.length + 1).padStart(3, "0")}`;

    const duplicate = allStudents.find(
      (s) => s.studentId === studentId || s.email === email
    );
    if (duplicate) {
      return NextResponse.json(
        { error: "A student with this ID or email already exists" },
        { status: 409 }
      );
    }

    const created = await repo.create("students", {
      studentId,
      fullName,
      email,
      phone,
      dateOfBirth: body.dateOfBirth || "",
      gender: body.gender || "Male",
      address: body.address || "",
      fatherName: body.fatherName || "",
      motherName: body.motherName || "",
      className,
      section: body.section || "A",
      rollNumber: body.rollNumber || `${className.replace(/\D/g, "") || "10"}${body.section || "A"}-${String(allStudents.length + 1).padStart(2, "0")}`,
      admissionDate: body.admissionDate || new Date().toISOString().split("T")[0],
      profileImage: body.profileImage || "",
      status: body.status || "Active",
    });

    await repo.logActivity({
      type: "student",
      title: `New student registered: ${created.fullName}`,
      description: `${created.studentId} enrolled in ${created.className} - Section ${created.section}.`,
      actor: user.name,
    });

    return NextResponse.json({ student: created, message: "Student added successfully" }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to add student" }, { status: 500 });
  }
}
