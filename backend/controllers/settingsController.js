const User = require("../models/User");
const Setting = require("../models/Setting");
const { sendSuccess, sendError, asyncHandler } = require("../utils/apiResponse");

const DEFAULT_INSTITUTION = {
  institutionName: "EduFlow Academy & Institute",
  tagline: "Empowering Academic Excellence",
  email: "admissions@eduflow.edu",
  phone: "+1 (555) 800-4500",
  address: "1200 Academic Way, Springfield",
  website: "https://eduflow.edu",
  academicYear: "2026-2027",
  gradingScale: "Standard 5.00 GPA",
  currency: "USD",
};

// GET /api/settings
const getSettings = asyncHandler(async (req, res) => {
  const [institutionDoc] = await Promise.all([
    Setting.findOne({ key: "institution" }),
  ]);

  const profile = req.user.toJSON();
  const institution = institutionDoc ? institutionDoc.toJSON() : DEFAULT_INSTITUTION;

  return sendSuccess(
    res,
    200,
    "Settings loaded successfully",
    { profile, institution },
    { profile, institution }
  );
});

// PUT / PATCH /api/settings
const updateSettings = asyncHandler(async (req, res) => {
  const { section, data } = req.body;
  if (!data || typeof data !== "object") {
    return sendError(res, 400, "Settings payload data is required.");
  }

  if (section === "profile") {
    const updates = {};
    if (typeof data.name === "string" && data.name.trim()) updates.name = data.name.trim();
    if (typeof data.phone === "string") updates.phone = data.phone.trim();
    if (typeof data.department === "string") updates.department = data.department.trim();
    if (typeof data.avatar === "string") updates.avatar = data.avatar.trim();

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });
    const profile = updated.toJSON();
    return sendSuccess(res, 200, "Profile updated successfully", { profile }, { profile });
  }

  if (section === "preferences") {
    const updates = {};
    if (data.themePreference && ["light", "dark", "system"].includes(data.themePreference)) {
      updates.themePreference = data.themePreference;
    }
    if (data.notificationPreferences && typeof data.notificationPreferences === "object") {
      updates.notificationPreferences = {
        emailAlerts: Boolean(data.notificationPreferences.emailAlerts),
        paymentAlerts: Boolean(data.notificationPreferences.paymentAlerts),
        attendanceAlerts: Boolean(data.notificationPreferences.attendanceAlerts),
        examAlerts: Boolean(data.notificationPreferences.examAlerts),
      };
    }

    const updated = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });
    const profile = updated.toJSON();
    return sendSuccess(res, 200, "Preferences saved successfully", { profile }, { profile });
  }

  if (section === "institution") {
    if (!["Super Admin", "Admin"].includes(req.user.role)) {
      return sendError(res, 403, "Only Admins can update institution settings.");
    }

    const allowedFields = [
      "institutionName",
      "tagline",
      "email",
      "phone",
      "address",
      "website",
      "academicYear",
      "gradingScale",
      "currency",
    ];
    const updates = { key: "institution" };
    allowedFields.forEach((f) => {
      if (data[f] !== undefined) updates[f] = String(data[f]).trim();
    });

    const updatedInst = await Setting.findOneAndUpdate({ key: "institution" }, updates, {
      new: true,
      upsert: true,
      runValidators: true,
    });
    const institution = updatedInst.toJSON();
    return sendSuccess(
      res,
      200,
      "Institution settings updated successfully",
      { institution },
      { institution }
    );
  }

  return sendError(res, 400, "Invalid settings section.");
});

module.exports = {
  getSettings,
  updateSettings,
};
