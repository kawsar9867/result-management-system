const Subject = require("../models/Subject");
const Teacher = require("../models/Teacher");
const { sendSuccess, sendError, sanitizeRegex, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");
const { resolveLinkedTeacher } = require("../middleware/authMiddleware");

// GET /api/subjects
const getSubjects = asyncHandler(async (req, res) => {
  const search = String(req.query.search || "").trim();
  const className = String(req.query.className || "").trim();
  const department = String(req.query.department || "").trim();

  const filter = {};
  if (search) {
    const re = new RegExp(sanitizeRegex(search), "i");
    filter.$or = [{ name: re }, { code: re }, { teacherName: re }, { department: re }];
  }
  if (className && className !== "All") filter.className = className;
  if (department && department !== "All") filter.department = department;

  if (req.user.role === "Teacher" && req.query.assignedOnly === "true") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (!teacher) {
      return sendSuccess(res, 200, "Subjects fetched successfully", [], { subjects: [] });
    }
    filter.$or = [
      { teacherId: String(teacher._id) },
      { className: { $in: teacher.assignedClasses || [] } },
    ];
  }

  const docs = await Subject.find(filter).sort({ className: 1, name: 1 });
  const subjects = docs.map((s) => s.toJSON());

  return sendSuccess(res, 200, "Subjects fetched successfully", subjects, { subjects });
});

// GET /api/subjects/:id
const getSubjectById = asyncHandler(async (req, res) => {
  const subject = await Subject.findById(req.params.id);
  if (!subject) {
    return sendError(res, 404, "Subject not found.");
  }
  const data = subject.toJSON();
  return sendSuccess(res, 200, "Subject fetched successfully", data, { subject: data });
});

// POST /api/subjects
const createSubject = asyncHandler(async (req, res) => {
  let teacherName = String(req.body.teacherName || "").trim();
  if (req.body.teacherId && !teacherName) {
    const t = await Teacher.findById(req.body.teacherId).catch(() => null);
    if (t) teacherName = t.fullName;
  }

  const totalMarks = Number(req.body.totalMarks || 100);
  const passMarks = Number(req.body.passMarks ?? Math.round(totalMarks * 0.33));
  if (passMarks > totalMarks) {
    return sendError(res, 400, "Passing marks cannot exceed total marks.");
  }

  const created = await Subject.create({
    code: String(req.body.code || "").trim().toUpperCase(),
    name: String(req.body.name || "").trim(),
    description: String(req.body.description || "").trim(),
    department: String(req.body.department || "General").trim(),
    className: String(req.body.className || "").trim(),
    credits: Number(req.body.credits || 3),
    totalMarks,
    passMarks,
    teacherId: req.body.teacherId || "",
    teacherName,
    status: req.body.status || "Active",
  });

  const data = created.toJSON();
  await logActivity({
    type: "course",
    title: `Subject created: ${data.code} - ${data.name}`,
    description: `Assigned to ${data.className} (${data.teacherName || "Unassigned"}).`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Subject created successfully", data, { subject: data });
});

// PATCH / PUT /api/subjects/:id
const updateSubject = asyncHandler(async (req, res) => {
  const allowedFields = [
    "code",
    "name",
    "description",
    "department",
    "className",
    "credits",
    "totalMarks",
    "passMarks",
    "teacherId",
    "teacherName",
    "status",
  ];
  const updates = {};
  allowedFields.forEach((f) => {
    if (req.body[f] !== undefined) {
      updates[f] = f === "code" ? String(req.body[f]).trim().toUpperCase() : req.body[f];
    }
  });

  if (updates.teacherId) {
    const t = await Teacher.findById(updates.teacherId).catch(() => null);
    if (t) updates.teacherName = t.fullName;
  }

  const existing = await Subject.findById(req.params.id);
  if (!existing) {
    return sendError(res, 404, "Subject not found.");
  }
  const nextTotal = updates.totalMarks !== undefined ? Number(updates.totalMarks) : existing.totalMarks;
  const nextPass = updates.passMarks !== undefined ? Number(updates.passMarks) : existing.passMarks;
  if (!Number.isFinite(nextTotal) || nextTotal <= 0 || !Number.isFinite(nextPass) || nextPass < 0 || nextPass > nextTotal) {
    return sendError(res, 400, "Passing marks must be between 0 and total marks.");
  }

  const updated = await Subject.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  const data = updated.toJSON();
  return sendSuccess(res, 200, "Subject updated successfully", data, { subject: data });
});

// DELETE /api/subjects/:id
const deleteSubject = asyncHandler(async (req, res) => {
  const deleted = await Subject.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Subject not found.");
  }
  return sendSuccess(res, 200, "Subject deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  getSubjects,
  getSubjectById,
  createSubject,
  updateSubject,
  deleteSubject,
};
