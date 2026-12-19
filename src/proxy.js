import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

const AUTH_COOKIE = "eduflow_token";

async function verifySessionState(token) {
  if (!token) return "missing";

  // Verify signature directly only when a server-only JWT_SECRET is explicitly
  // shared with Next.js AND matches the Express backend secret.
  // Otherwise, defer authoritative JWT verification to the Express backend
  // (/api/auth/me and all protected API routes) to avoid duplicating secrets.
  const secret = String(process.env.JWT_SECRET || "").trim();
  if (secret) {
    try {
      await jwtVerify(token, new TextEncoder().encode(secret), {
        algorithms: ["HS256"],
      });
      return "valid";
    } catch {
      return "invalid";
    }
  }

  return "unverified";
}

export async function proxy(request) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(AUTH_COOKIE)?.value;
  const sessionState = await verifySessionState(token);

  if (pathname.startsWith("/dashboard")) {
    if (sessionState === "missing" || sessionState === "invalid") {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("redirect", `${pathname}${search}`);
      const response = NextResponse.redirect(loginUrl);
      if (sessionState === "invalid") {
        response.cookies.delete(AUTH_COOKIE);
      }
      return response;
    }
  }

  if (pathname === "/login" || pathname === "/register") {
    // Only redirect away from auth pages on a cryptographically verified token.
    // When JWT_SECRET is not shared with Next.js, AuthContext handles the redirect
    // after /api/auth/me confirms the session, preventing redirect loops on stale cookies.
    if (sessionState === "valid") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    if (sessionState === "invalid") {
      const response = NextResponse.next();
      response.cookies.delete(AUTH_COOKIE);
      return response;
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/dashboard/:path*", "/login", "/register"],
};
