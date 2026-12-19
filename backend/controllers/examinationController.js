const Examination = require("../models/Examination");
const { sendSuccess, sendError, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");
const { resolveLinkedTeacher } = require("../middleware/authMiddleware");

// GET /api/examinations
const getExaminations = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.className && req.query.className !== "All") {
    filter.className = String(req.query.className).trim();
  }
  if (req.query.status && req.query.status !== "All") {
    filter.status = String(req.query.status).trim();
  }

  const docs = await Examination.find(filter).sort({ startDate: -1 });
  const examinations = docs.map((e) => e.toJSON());

  return sendSuccess(res, 200, "Examinations fetched successfully", examinations, { examinations });
});

// GET /api/examinations/:id
const getExaminationById = asyncHandler(async (req, res) => {
  const exam = await Examination.findById(req.params.id);
  if (!exam) {
    return sendError(res, 404, "Examination not found.");
  }
  const data = exam.toJSON();
  return sendSuccess(res, 200, "Examination fetched successfully", data, { examination: data });
});

// POST /api/examinations
const createExamination = asyncHandler(async (req, res) => {
  const targetClass = String(req.body.className || "").trim();
  if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (
      teacher &&
      Array.isArray(teacher.assignedClasses) &&
      teacher.assignedClasses.length > 0 &&
      !teacher.assignedClasses.includes(targetClass)
    ) {
      return sendError(res, 403, `You are not assigned to schedule exams for ${targetClass}.`);
    }
  }

  const created = await Examination.create({
    title: String(req.body.title || "").trim(),
    examType: req.body.examType || "Midterm",
    className: targetClass,
    section: req.body.section || "All",
    academicYear: req.body.academicYear || "2026-2027",
    startDate: String(req.body.startDate || "").trim(),
    endDate: String(req.body.endDate || "").trim(),
    status: req.body.status || "Scheduled",
    subjects: Array.isArray(req.body.subjects) ? req.body.subjects : [],
  });

  const data = created.toJSON();

  await logActivity({
    type: "result",
    title: `Examination created: ${data.title}`,
    description: `Scheduled for ${data.className} (${data.startDate} to ${data.endDate}).`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Examination created successfully", data, { examination: data });
});

// PATCH / PUT /api/examinations/:id
const updateExamination = asyncHandler(async (req, res) => {
  const allowedFields = [
    "title",
    "examType",
    "className",
    "section",
    "academicYear",
    "startDate",
    "endDate",
    "status",
    "subjects",
  ];
  const updates = {};
  allowedFields.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  const existing = await Examination.findById(req.params.id);
  if (!existing) {
    return sendError(res, 404, "Examination not found.");
  }
  if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    const nextClass = updates.className || existing.className;
    if (
      teacher &&
      Array.isArray(teacher.assignedClasses) &&
      teacher.assignedClasses.length > 0 &&
      (!teacher.assignedClasses.includes(existing.className) || !teacher.assignedClasses.includes(nextClass))
    ) {
      return sendError(res, 403, `You are not assigned to modify exams for ${nextClass}.`);
    }
  }

  const updated = await Examination.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  const data = updated.toJSON();
  return sendSuccess(res, 200, "Examination updated successfully", data, { examination: data });
});

// DELETE /api/examinations/:id
const deleteExamination = asyncHandler(async (req, res) => {
  const existing = await Examination.findById(req.params.id);
  if (!existing) {
    return sendError(res, 404, "Examination not found.");
  }
  if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (
      teacher &&
      Array.isArray(teacher.assignedClasses) &&
      teacher.assignedClasses.length > 0 &&
      !teacher.assignedClasses.includes(existing.className)
    ) {
      return sendError(res, 403, `You are not assigned to delete exams for ${existing.className}.`);
    }
  }
  const deleted = await Examination.findByIdAndDelete(req.params.id);
  return sendSuccess(res, 200, "Examination deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  getExaminations,
  getExaminationById,
  createExamination,
  updateExamination,
  deleteExamination,
};
