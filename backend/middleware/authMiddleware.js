const mongoose = require("mongoose");
const User = require("../models/User");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const { AUTH_COOKIE, verifyToken } = require("../utils/generateToken");
const { sendError } = require("../utils/apiResponse");

/**
 * Verifies JWT from HTTP-only cookie (preferred) or Authorization Bearer header.
 * Always loads the authoritative user record from MongoDB so roles and account
 * status can never be forged by the client.
 */
async function protect(req, res, next) {
  try {
    let token = req.cookies?.[AUTH_COOKIE] || null;

    if (!token && req.headers.authorization?.startsWith("Bearer ")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return sendError(res, 401, "Authentication required. Please sign in.");
    }

    const decoded = verifyToken(token);
    if (!decoded?.sub || !mongoose.Types.ObjectId.isValid(decoded.sub)) {
      return sendError(res, 401, "Invalid authentication token.");
    }

    const user = await User.findById(decoded.sub);
    if (!user) {
      return sendError(res, 401, "User account no longer exists.");
    }

    if (user.status !== "Active") {
      return sendError(res, 403, "This account has been deactivated.");
    }

    req.user = user;
    next();
  } catch (err) {
    if (err.name === "TokenExpiredError") {
      return sendError(res, 401, "Your session has expired. Please sign in again.");
    }
    if (err.name === "JsonWebTokenError") {
      return sendError(res, 401, "Invalid authentication token.");
    }
    next(err);
  }
}

/**
 * Resolves the Student document linked to the authenticated Student user (by userId or email).
 */
async function resolveLinkedStudent(user) {
  if (!user || user.role !== "Student") return null;
  const student = await Student.findOne({
    $or: [{ userId: user._id }, { email: user.email.toLowerCase() }],
  });
  return student;
}

/**
 * Resolves the Teacher document linked to the authenticated Teacher user (by userId or email).
 */
async function resolveLinkedTeacher(user) {
  if (!user || user.role !== "Teacher") return null;
  const teacher = await Teacher.findOne({
    $or: [{ userId: user._id }, { email: user.email.toLowerCase() }],
  });
  return teacher;
}

module.exports = {
  protect,
  resolveLinkedStudent,
  resolveLinkedTeacher,
};
