const bcrypt = require("bcrypt");
const User = require("../models/User");
const { generateToken, attachAuthCookie, clearAuthCookie } = require("../utils/generateToken");
const { sendSuccess, sendError, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");

const SALT_ROUNDS = 10;

// POST /api/auth/register
const register = asyncHandler(async (req, res) => {
  const name = String(req.body.fullName || req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const confirmPassword = req.body.confirmPassword;
  if (confirmPassword !== undefined && password !== String(confirmPassword)) {
    return sendError(res, 400, "Passwords do not match.");
  }
  const phone = String(req.body.phone || "").trim();
  const department = String(req.body.department || "General Studies").trim();

  // Never trust user-provided roles on public registration; default strictly to Student.
  // Admins manage roles and create Teacher/Admin accounts via /api/auth/users.
  const role = "Student";

  const existing = await User.findOne({ email });
  if (existing) {
    return sendError(res, 409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const created = await User.create({
    name,
    email,
    passwordHash,
    role,
    phone,
    department,
    avatar: "",
    status: "Active",
    themePreference: "light",
    notificationPreferences: {
      emailAlerts: true,
      paymentAlerts: true,
      attendanceAlerts: true,
      examAlerts: true,
    },
  });

  const safeUser = created.toJSON();
  const token = generateToken(created);
  attachAuthCookie(res, token, req);

  await logActivity({
    type: "student",
    title: `New ${role} account registered`,
    description: `${name} (${email}) joined EduFlow.`,
    actor: name,
  });

  return sendSuccess(res, 201, "Account created successfully", safeUser, {
    user: safeUser,
  });
});

// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");

  if (!email || !password) {
    return sendError(res, 400, "Email and password are required.");
  }

  const user = await User.findOne({ email }).select("+passwordHash");
  if (!user || typeof user.passwordHash !== "string" || !user.passwordHash) {
    return sendError(res, 401, "Invalid email or password.");
  }

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    return sendError(res, 401, "Invalid email or password.");
  }

  if (user.status !== "Active") {
    return sendError(res, 403, "This account has been deactivated.");
  }

  const safeUser = user.toJSON();
  const token = generateToken(user);
  attachAuthCookie(res, token, req);

  return sendSuccess(res, 200, "Signed in successfully", safeUser, {
    user: safeUser,
  });
});

// POST /api/auth/logout
const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res, req);
  return sendSuccess(res, 200, "Signed out successfully");
});

// GET /api/auth/me
const getMe = asyncHandler(async (req, res) => {
  const safeUser = req.user.toJSON();
  return sendSuccess(res, 200, "Profile loaded successfully", safeUser, {
    user: safeUser,
  });
});

// PATCH /api/auth/update-profile
const updateProfile = asyncHandler(async (req, res) => {
  const updates = {};
  const allowedName = req.body.fullName ?? req.body.name;
  if (typeof allowedName === "string" && allowedName.trim()) {
    updates.name = allowedName.trim();
  }
  if (typeof req.body.phone === "string") updates.phone = req.body.phone.trim();
  if (typeof req.body.department === "string") updates.department = req.body.department.trim();
  if (typeof req.body.avatar === "string") {
    const avatar = req.body.avatar.trim();
    const isSafeAvatar =
      avatar === "" ||
      avatar.startsWith("/uploads/") ||
      /^https?:\/\//i.test(avatar);
    if (!isSafeAvatar) {
      return sendError(res, 400, "Avatar must be an uploaded image path or HTTP(S) URL.");
    }
    updates.avatar = avatar;
  }
  if (typeof req.body.themePreference === "string" && ["light", "dark", "system"].includes(req.body.themePreference)) {
    updates.themePreference = req.body.themePreference;
  }
  if (req.body.notificationPreferences && typeof req.body.notificationPreferences === "object") {
    updates.notificationPreferences = {
      emailAlerts: Boolean(req.body.notificationPreferences.emailAlerts),
      paymentAlerts: Boolean(req.body.notificationPreferences.paymentAlerts),
      attendanceAlerts: Boolean(req.body.notificationPreferences.attendanceAlerts),
      examAlerts: Boolean(req.body.notificationPreferences.examAlerts),
    };
  }

  const updated = await User.findByIdAndUpdate(req.user._id, updates, {
    new: true,
    runValidators: true,
  });
  const safeUser = updated.toJSON();

  return sendSuccess(res, 200, "Profile updated successfully", safeUser, {
    user: safeUser,
    profile: safeUser,
  });
});

// PATCH /api/auth/change-password (and POST alias for existing frontend compatibility)
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select("+passwordHash");
  if (!user || typeof user.passwordHash !== "string" || !user.passwordHash) {
    return sendError(res, 404, "User account not found.");
  }

  const valid = await bcrypt.compare(String(currentPassword || ""), user.passwordHash);
  if (!valid) {
    return sendError(res, 400, "Current password is incorrect.");
  }

  user.passwordHash = await bcrypt.hash(String(newPassword), SALT_ROUNDS);
  await user.save();

  return sendSuccess(res, 200, "Password updated successfully");
});

// POST /api/auth/forgot-password
// Disabled for unauthenticated direct password overwrite to prevent account takeover.
// Administrators can reset or manage user access via Settings -> Users & Roles.
const forgotPassword = asyncHandler(async (req, res) => {
  const email = String(req.body.email || "").trim().toLowerCase();
  if (!email) {
    return sendError(res, 400, "Email address is required.");
  }

  return sendError(
    res,
    501,
    "Self-service password reset requires email verification, which is not configured yet. Please contact your institution administrator to reset your password."
  );
});

// GET /api/auth/users (Admin only)
const getAllUsers = asyncHandler(async (req, res) => {
  const users = await User.find().sort({ createdAt: -1 });
  const list = users.map((u) => u.toJSON());
  return sendSuccess(res, 200, "Users loaded successfully", list, { users: list });
});

// PATCH /api/auth/users/:id/role (Admin only)
const updateUserRole = asyncHandler(async (req, res) => {
  const { role, status } = req.body;
  const target = await User.findById(req.params.id);
  if (!target) {
    return sendError(res, 404, "User not found.");
  }

  if (String(target._id) === String(req.user._id)) {
    return sendError(res, 400, "You cannot change your own role or deactivate your own account.");
  }

  if (target.role === "Super Admin" && req.user.role !== "Super Admin") {
    return sendError(res, 403, "Only a Super Admin can modify a Super Admin account.");
  }

  const updates = {};

  if (role) {
    if (!["Super Admin", "Admin", "Teacher", "Student"].includes(role)) {
      return sendError(res, 400, "Invalid user role.");
    }
    if (role === "Super Admin" && req.user.role !== "Super Admin") {
      return sendError(res, 403, "Only a Super Admin can assign the Super Admin role.");
    }
    updates.role = role;
  }

  if (status) {
    if (!["Active", "Inactive"].includes(status)) {
      return sendError(res, 400, "Invalid status.");
    }
    updates.status = status;
  }

  if (Object.keys(updates).length === 0) {
    return sendError(res, 400, "No valid updates provided.");
  }

  const updated = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  const safeUser = updated.toJSON();
  return sendSuccess(res, 200, "User access updated successfully", safeUser, { user: safeUser });
});

// POST /api/auth/users (Admin-controlled user creation with explicit role)
const createUserByAdmin = asyncHandler(async (req, res) => {
  const name = String(req.body.fullName || req.body.name || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const password = String(req.body.password || "");
  const confirmPassword = req.body.confirmPassword;
  if (confirmPassword !== undefined && password !== String(confirmPassword)) {
    return sendError(res, 400, "Passwords do not match.");
  }
  const phone = String(req.body.phone || "").trim();
  const department = String(req.body.department || "General Studies").trim();
  const requestedRole = String(req.body.role || "Student").trim();

  const allowedRoles =
    req.user.role === "Super Admin"
      ? ["Super Admin", "Admin", "Teacher", "Student"]
      : ["Admin", "Teacher", "Student"];
  if (!allowedRoles.includes(requestedRole)) {
    return sendError(res, 403, `You are not permitted to create a '${requestedRole}' account.`);
  }

  const existing = await User.findOne({ email });
  if (existing) {
    return sendError(res, 409, "An account with this email already exists.");
  }

  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  const created = await User.create({
    name,
    email,
    passwordHash,
    role: requestedRole,
    phone,
    department,
    status: "Active",
  });

  const safeUser = created.toJSON();
  await logActivity({
    type: "student",
    title: `User account created: ${name} (${requestedRole})`,
    description: `${email} added by ${req.user.name}.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "User account created successfully", safeUser, { user: safeUser });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  changePassword,
  forgotPassword,
  getAllUsers,
  updateUserRole,
  createUserByAdmin,
};
