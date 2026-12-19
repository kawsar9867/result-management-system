import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { repo } from "@/lib/repository";
import { attachSessionCookie, signSessionToken } from "@/lib/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    const role = ["Student", "Teacher", "Admin"].includes(body.role) ? body.role : "Student";
    const department = String(body.department || "General Studies").trim();
    const phone = String(body.phone || "").trim();

    if (!name || !email || password.length < 6) {
      return NextResponse.json(
        { error: "Name, valid email, and password (min 6 chars) are required" },
        { status: 400 }
      );
    }

    const existing = await repo.findOne("users", { email });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists" }, { status: 409 });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await repo.create("users", {
      name,
      email,
      passwordHash,
      role,
      phone,
      department,
      avatar: "",
      status: "Active",
      themePreference: "light",
      notificationPreferences: {
        emailAlerts: true,
        paymentAlerts: true,
        attendanceAlerts: true,
        examAlerts: true,
      },
    });

    const token = await signSessionToken(created);
    const { passwordHash: _, ...safeUser } = created;

    await repo.logActivity({
      type: "student",
      title: `New ${role} account registered`,
      description: `${name} (${email}) joined EduFlow.`,
      actor: name,
    });

    const response = NextResponse.json(
      { user: safeUser, message: "Account created successfully" },
      { status: 201 }
    );
    return attachSessionCookie(response, token, request);
  } catch (err) {
    return NextResponse.json({ error: err.message || "Registration failed" }, { status: 500 });
  }
}
