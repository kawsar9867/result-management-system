import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { requireApiAuth } from "@/lib/apiUtils";
import { repo } from "@/lib/repository";

export async function POST(request) {
  const { user, errorResponse } = await requireApiAuth(request);
  if (errorResponse) return errorResponse;

  try {
    const { currentPassword, newPassword } = await request.json();
    if (!currentPassword || !newPassword || newPassword.length < 6) {
      return NextResponse.json(
        { error: "Current password and new password (min 6 chars) are required" },
        { status: 400 }
      );
    }

    const dbUser = await repo.findById("users", user.id);
    if (!dbUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const valid = await bcrypt.compare(currentPassword, dbUser.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Current password is incorrect" }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await repo.updateById("users", dbUser._id, { passwordHash });

    return NextResponse.json({ message: "Password updated successfully" });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to update password" }, { status: 500 });
  }
}
