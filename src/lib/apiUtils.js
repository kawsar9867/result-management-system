import { NextResponse } from "next/server";
import { getSessionUser } from "./auth";
import { canWrite } from "./rbac";

export async function requireApiAuth(request, writeResource = null) {
  const user = await getSessionUser(request);
  if (!user) {
    return {
      user: null,
      errorResponse: NextResponse.json({ error: "Authentication required" }, { status: 401 }),
    };
  }

  if (writeResource && !canWrite(user.role, writeResource)) {
    return {
      user: null,
      errorResponse: NextResponse.json(
        { error: `Role '${user.role}' does not have permission to modify ${writeResource}` },
        { status: 403 }
      ),
    };
  }

  return { user, errorResponse: null };
}

export function apiError(message, status = 400) {
  return NextResponse.json({ error: message }, { status });
}
