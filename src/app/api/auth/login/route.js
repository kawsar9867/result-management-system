import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { repo } from "@/lib/repository";
import { attachSessionCookie, signSessionToken } from "@/lib/auth";

export async function POST(request) {
  try {
    const body = await request.json();
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");

    if (!email || !password) {
      return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
    }

    const user = await repo.findOne("users", { email });
    if (!user) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
    }

    if (user.status === "Inactive") {
      return NextResponse.json({ error: "This account has been deactivated" }, { status: 403 });
    }

    const token = await signSessionToken(user);
    const { passwordHash: _, ...safeUser } = user;

    const response = NextResponse.json({ user: safeUser, message: "Signed in successfully" });
    return attachSessionCookie(response, token, request);
  } catch (err) {
    return NextResponse.json({ error: err.message || "Failed to sign in" }, { status: 500 });
  }
}
