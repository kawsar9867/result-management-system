import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { repo } from "@/lib/repository";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const newPassword = String(body.newPassword || "");

    if (!email) {
      return NextResponse.json({ error: "Email address is required" }, { status: 400 });
    }

    const user = await repo.findOne("users", { email });
    if (!user) {
      // Return generic success if checking email existence or clear validation for demo reset
      return NextResponse.json(
        { error: "No registered account found for that email address" },
        { status: 404 }
      );
    }

    if (newPassword) {
      if (newPassword.length < 6) {
        return NextResponse.json(
          { error: "New password must be at least 6 characters" },
          { status: 400 }
        );
      }
      const passwordHash = await bcrypt.hash(newPassword, 10);
      await repo.updateById("users", user._id, { passwordHash });
      return NextResponse.json({ message: "Password has been reset. You can sign in now." });
    }

    return NextResponse.json({
      verified: true,
      message: "Account verified. Enter your new password to complete reset.",
    });
  } catch (err) {
    return NextResponse.json({ error: err.message || "Reset failed" }, { status: 500 });
  }
}
