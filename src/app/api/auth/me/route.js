import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { repo } from "@/lib/repository";

export async function GET(request) {
  const session = await getSessionUser(request);
  if (!session) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const user = await repo.findById("users", session.id);
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const { passwordHash: _, ...safeUser } = user;
  return NextResponse.json({ user: safeUser });
}
