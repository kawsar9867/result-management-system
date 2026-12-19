import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";
import { canWrite } from "@/lib/rbac";

export async function GET(request) {
  const { user, errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const [dbUser, institution] = await Promise.all([
      repo.findById("users", user.id),
      repo.findOne("settings", { key: "institution" }),
    ]);

    const safeUser = dbUser
      ? (({ passwordHash: _, ...rest }) => rest)(dbUser)
      : user;

    return NextResponse.json({
      profile: safeUser,
      institution: institution || {
        institutionName: "EduFlow Academy & Institute",
        tagline: "Empowering Academic Excellence",
        email: "admissions@eduflow.edu",
        phone: "+1 (555) 800-4500",
        address: "1200 Academic Way, Springfield",
        website: "https://eduflow.edu",
        academicYear: "2026-2027",
        gradingScale: "4.0 GPA Standard",
        currency: "USD",
      },
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to load settings" }, { status: 500 });
  }
}

export async function PUT(request) {
  const { user, errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const body = await request.json();
    const { section, data } = body;

    if (section === "profile") {
      const updatedUser = await repo.updateById("users", user.id, {
        name: data.name,
        phone: data.phone,
        department: data.department,
        avatar: data.avatar,
      });
      const { passwordHash: _, ...safeUser } = updatedUser;
      return NextResponse.json({ profile: safeUser, message: "Profile updated" });
    }

    if (section === "preferences") {
      const updatedUser = await repo.updateById("users", user.id, {
        themePreference: data.themePreference,
        notificationPreferences: data.notificationPreferences,
      });
      const { passwordHash: _, ...safeUser } = updatedUser;
      return NextResponse.json({ profile: safeUser, message: "Preferences saved" });
    }

    if (section === "institution") {
      if (!canWrite(user.role, "institutionSettings")) {
        return NextResponse.json(
          { error: "Only Admins can update institution settings" },
          { status: 403 }
        );
      }
      const updatedInst = await repo.upsertSetting("institution", data);
      return NextResponse.json({
        institution: updatedInst,
        message: "Institution settings updated",
      });
    }

    return NextResponse.json({ error: "Invalid settings section" }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update settings" }, { status: 500 });
  }
}
