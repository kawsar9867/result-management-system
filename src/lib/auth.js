import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

export const AUTH_COOKIE = "eduflow_token";

function getSecret() {
  const secret = process.env.JWT_SECRET || "eduflow-sms-production-secret-2026-key";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(user) {
  return new SignJWT({
    sub: String(user._id),
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySessionToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return payload;
  } catch {
    return null;
  }
}

export async function getSessionUser(request) {
  let token = null;
  if (request?.cookies) {
    token = request.cookies.get(AUTH_COOKIE)?.value;
  } else {
    const cookieStore = await cookies();
    token = cookieStore.get(AUTH_COOKIE)?.value;
  }
  const payload = await verifySessionToken(token);
  if (!payload?.sub) return null;
  return {
    id: payload.sub,
    email: payload.email,
    name: payload.name,
    role: payload.role,
  };
}

export function attachSessionCookie(response, token, request = null) {
  const isHttps =
    request?.headers?.get("x-forwarded-proto") === "https" ||
    request?.url?.startsWith("https://");

  response.cookies.set(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: Boolean(isHttps),
  });
  return response;
}

export function clearSessionCookie(response) {
  response.cookies.set(AUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
