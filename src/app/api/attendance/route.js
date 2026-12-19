import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function GET(request) {
  const { errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const { searchParams } = new URL(request.url);
    const date = searchParams.get("date") || "";
    const className = searchParams.get("className") || "";
    const section = searchParams.get("section") || "";

    let sheets = await repo.findAll("attendance", {}, { date: -1 });
    if (date) {
      sheets = sheets.filter((a) => a.date === date);
    }
    if (className && className !== "All") {
      sheets = sheets.filter((a) => a.className === className);
    }
    if (section && section !== "All") {
      sheets = sheets.filter((a) => a.section === section);
    }

    // Compute overall summary
    let totalMarks = 0;
    let present = 0;
    let absent = 0;
    let late = 0;
    let leave = 0;
    sheets.forEach((sheet) => {
      (sheet.records || []).forEach((rec) => {
        totalMarks += 1;
        if (rec.status === "Present") present += 1;
        else if (rec.status === "Absent") absent += 1;
        else if (rec.status === "Late") late += 1;
        else if (rec.status === "Leave") leave += 1;
      });
    });

    const attendanceRate =
      totalMarks > 0 ? Number((((present + late) / totalMarks) * 100).toFixed(1)) : 0;

    return NextResponse.json({
      attendance: sheets,
      summary: { totalMarks, present, absent, late, leave, attendanceRate },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load attendance" }, { status: 500 });
  }
}

export async function POST(request) {
  const { user, errorResponse } = await requireApiAuth(request, "attendance");
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const date = String(body.date || "").trim();
    const className = String(body.className || "").trim();
    const section = String(body.section || "A").trim();
    const records = Array.isArray(body.records) ? body.records : [];

    if (!date || !className || records.length === 0) {
      return NextResponse.json(
        { error: "Date, class, and student attendance records are required" },
        { status: 400 }
      );
    }

    // Check if an attendance sheet already exists for this date + class + section
    const existing = await repo.findOne("attendance", { date, className, section });
    let saved;
    if (existing) {
      saved = await repo.updateById("attendance", existing._id, {
        records,
        markedBy: user.name,
      });
    } else {
      saved = await repo.create("attendance", {
        date,
        className,
        section,
        records,
        markedBy: user.name,
      });
    }

    await repo.logActivity({
      type: "attendance",
      title: `Attendance recorded for ${className} - ${section}`,
      description: `Marked ${records.length} students for ${date}.`,
      actor: user.name,
    });

    return NextResponse.json({ attendance: saved, message: "Attendance saved successfully" }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to save attendance" }, { status: 500 });
  }
}
