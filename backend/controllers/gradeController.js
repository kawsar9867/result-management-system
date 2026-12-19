const GradingScale = require("../models/GradingScale");
const { DEFAULT_GRADING_RULES, normalizeRules } = require("../utils/grading");
const { sendSuccess, sendError, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");

async function getActiveGradingScale(scaleId = null) {
  if (scaleId) {
    const byId = await GradingScale.findById(scaleId).catch(() => null);
    if (byId) return byId.toJSON();
  }
  const defaultScale = await GradingScale.findOne({ isDefault: true });
  if (defaultScale) return defaultScale.toJSON();

  const firstScale = await GradingScale.findOne().sort({ createdAt: 1 });
  if (firstScale) return firstScale.toJSON();

  return {
    _id: "",
    name: "Standard 5.00 GPA",
    description: "Default 5.00 GPA grading scale (A+ 80–100 down to F 0–32).",
    maxGpa: 5.0,
    isDefault: true,
    rules: DEFAULT_GRADING_RULES,
  };
}

// GET /api/grades
const getGradingScales = asyncHandler(async (_req, res) => {
  const docs = await GradingScale.find().sort({ isDefault: -1, createdAt: 1 });
  const scales = docs.map((s) => s.toJSON());
  const defaultScale = scales.find((s) => s.isDefault) || {
    _id: "",
    name: "Standard 5.00 GPA",
    description: "Default 5.00 GPA grading scale (A+ 80–100 down to F 0–32).",
    maxGpa: 5.0,
    isDefault: true,
    rules: DEFAULT_GRADING_RULES,
    isBuiltInDefault: true,
  };

  return sendSuccess(
    res,
    200,
    "Grading scales fetched successfully",
    { scales, defaultScale },
    { scales, defaultScale }
  );
});

// POST /api/grades
const createGradingScale = asyncHandler(async (req, res) => {
  const name = String(req.body.name || "").trim();
  const rules = normalizeRules(req.body.rules);
  const maxGpa =
    Number(req.body.maxGpa) ||
    Math.max(...rules.map((r) => Number(r.gradePoint || 0)), 5.0);
  const isDefault = Boolean(req.body.isDefault);

  if (isDefault) {
    await GradingScale.updateMany({}, { isDefault: false });
  }

  const created = await GradingScale.create({
    name,
    description: String(req.body.description || "").trim(),
    maxGpa,
    isDefault,
    rules,
  });

  const data = created.toJSON();
  await logActivity({
    type: "result",
    title: `Grading scale created: ${data.name}`,
    description: `Max GPA ${data.maxGpa} with ${data.rules.length} grade bands.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Grading scale created successfully", data, { scale: data });
});

// PATCH / PUT /api/grades/:id
const updateGradingScale = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.name !== undefined) updates.name = String(req.body.name).trim();
  if (req.body.description !== undefined) updates.description = String(req.body.description).trim();
  if (Array.isArray(req.body.rules) && req.body.rules.length > 0) {
    updates.rules = normalizeRules(req.body.rules);
    updates.maxGpa =
      Number(req.body.maxGpa) ||
      Math.max(...updates.rules.map((r) => Number(r.gradePoint || 0)), 1);
  } else if (req.body.maxGpa !== undefined) {
    updates.maxGpa = Number(req.body.maxGpa);
  }

  if (req.body.isDefault === true) {
    await GradingScale.updateMany({ _id: { $ne: req.params.id } }, { isDefault: false });
    updates.isDefault = true;
  } else if (req.body.isDefault === false) {
    updates.isDefault = false;
  }

  const updated = await GradingScale.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    return sendError(res, 404, "Grading scale not found.");
  }

  const data = updated.toJSON();
  return sendSuccess(res, 200, "Grading scale updated successfully", data, { scale: data });
});

// PATCH /api/grades/:id/default
const setDefaultGradingScale = asyncHandler(async (req, res) => {
  const target = await GradingScale.findById(req.params.id);
  if (!target) {
    return sendError(res, 404, "Grading scale not found.");
  }

  await GradingScale.updateMany({}, { isDefault: false });
  target.isDefault = true;
  await target.save();

  const data = target.toJSON();
  return sendSuccess(res, 200, `${data.name} set as default grading scale`, data, { scale: data });
});

// DELETE /api/grades/:id
const deleteGradingScale = asyncHandler(async (req, res) => {
  const deleted = await GradingScale.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Grading scale not found.");
  }
  return sendSuccess(res, 200, "Grading scale deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  getActiveGradingScale,
  getGradingScales,
  createGradingScale,
  updateGradingScale,
  setDefaultGradingScale,
  deleteGradingScale,
};
