const jwt = require("jsonwebtoken");

const AUTH_COOKIE = "eduflow_token";

function getJwtSecret() {
  const secret = String(process.env.JWT_SECRET || "").trim();
  if (!secret || secret.length < 16) {
    throw new Error(
      "JWT_SECRET is missing or too short. Please set a strong JWT_SECRET (min 16 characters) in backend/.env."
    );
  }
  return secret;
}

function getExpirySeconds() {
  const raw = String(process.env.JWT_EXPIRES_IN || "7d").trim();
  const match = raw.match(/^(\d+)([smhd])$/i);
  if (!match) return 60 * 60 * 24 * 7;
  const value = Number(match[1]);
  const unit = match[2].toLowerCase();
  const mult = { s: 1, m: 60, h: 3600, d: 86400 }[unit];
  return value * mult;
}

function generateToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    },
    getJwtSecret(),
    {
      algorithm: "HS256",
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
}

function verifyToken(token) {
  return jwt.verify(token, getJwtSecret(), { algorithms: ["HS256"] });
}

function getCookieOptions(req) {
  const isProd = process.env.NODE_ENV === "production";
  const isVercel = Boolean(process.env.VERCEL);
  const forwardedProto = String(req?.headers?.["x-forwarded-proto"] || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  const isHttps = Boolean(req?.secure || forwardedProto === "https");

  // Detect explicit cross-origin requests (e.g. separate Vercel domains calling backend directly)
  // vs same-origin / Next.js rewrite proxy / localhost.
  const rawSameSite = String(process.env.COOKIE_SAME_SITE || "").trim().toLowerCase();
  let sameSite = "lax";
  if (rawSameSite === "none" || rawSameSite === "lax" || rawSameSite === "strict") {
    sameSite = rawSameSite;
  } else if ((isProd || isVercel) && isHttps) {
    sameSite = "none";
  }

  const secure = sameSite === "none" ? true : Boolean(isHttps || isVercel);

  return {
    httpOnly: true,
    sameSite,
    secure,
    path: "/",
    maxAge: getExpirySeconds() * 1000,
  };
}

function attachAuthCookie(res, token, req) {
  res.cookie(AUTH_COOKIE, token, getCookieOptions(req));
}

function clearAuthCookie(res, req) {
  const opts = getCookieOptions(req);
  res.clearCookie(AUTH_COOKIE, {
    httpOnly: opts.httpOnly,
    sameSite: opts.sameSite,
    secure: opts.secure,
    path: "/",
  });
}

module.exports = {
  AUTH_COOKIE,
  generateToken,
  verifyToken,
  attachAuthCookie,
  clearAuthCookie,
};
