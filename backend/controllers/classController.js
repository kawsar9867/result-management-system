const ClassSection = require("../models/ClassSection");
const Student = require("../models/Student");
const Teacher = require("../models/Teacher");
const { sendSuccess, sendError, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");

function parseList(val) {
  if (Array.isArray(val)) return val.map((s) => String(s).trim()).filter(Boolean);
  if (typeof val === "string") {
    return val
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

// GET /api/classes
const getClasses = asyncHandler(async (_req, res) => {
  const [classesDocs, studentCounts] = await Promise.all([
    ClassSection.find().sort({ gradeLevel: 1, name: 1 }),
    Student.aggregate([{ $group: { _id: "$className", count: { $sum: 1 } } }]),
  ]);

  const countMap = {};
  studentCounts.forEach((row) => {
    countMap[row._id] = row.count;
  });

  const classes = classesDocs.map((cls) => {
    const obj = cls.toJSON();
    obj.studentCount = countMap[obj.name] || 0;
    return obj;
  });

  return sendSuccess(res, 200, "Classes fetched successfully", classes, { classes });
});

// GET /api/classes/:id
const getClassById = asyncHandler(async (req, res) => {
  const cls = await ClassSection.findById(req.params.id);
  if (!cls) {
    return sendError(res, 404, "Class not found.");
  }
  const data = cls.toJSON();
  data.studentCount = await Student.countDocuments({ className: data.name });
  return sendSuccess(res, 200, "Class fetched successfully", data, { classItem: data });
});

// POST /api/classes
const createClass = asyncHandler(async (req, res) => {
  let classTeacherName = String(req.body.classTeacherName || "").trim();
  if (req.body.classTeacherId && !classTeacherName) {
    const t = await Teacher.findById(req.body.classTeacherId).catch(() => null);
    if (t) classTeacherName = t.fullName;
  }

  const created = await ClassSection.create({
    name: String(req.body.name || "").trim(),
    gradeLevel: Number(req.body.gradeLevel || 10),
    sections: parseList(req.body.sections || "A, B"),
    classTeacherId: req.body.classTeacherId || "",
    classTeacherName,
    roomNumber: req.body.roomNumber || "",
    capacity: Number(req.body.capacity || 50),
    academicYear: req.body.academicYear || "2026-2027",
    subjects: parseList(req.body.subjects),
  });

  const data = created.toJSON();

  await logActivity({
    type: "course",
    title: `Class created: ${data.name}`,
    description: `Sections ${data.sections.join(", ")} added.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Class created successfully", data, { classItem: data });
});

// PATCH / PUT /api/classes/:id
const updateClass = asyncHandler(async (req, res) => {
  const allowedFields = [
    "name",
    "gradeLevel",
    "sections",
    "classTeacherId",
    "classTeacherName",
    "roomNumber",
    "capacity",
    "academicYear",
    "subjects",
  ];
  const updates = {};
  allowedFields.forEach((f) => {
    if (req.body[f] !== undefined) {
      updates[f] = ["sections", "subjects"].includes(f) ? parseList(req.body[f]) : req.body[f];
    }
  });

  if (updates.classTeacherId) {
    const t = await Teacher.findById(updates.classTeacherId).catch(() => null);
    if (t) updates.classTeacherName = t.fullName;
  }

  const updated = await ClassSection.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    return sendError(res, 404, "Class not found.");
  }

  const data = updated.toJSON();
  return sendSuccess(res, 200, "Class updated successfully", data, { classItem: data });
});

// DELETE /api/classes/:id
const deleteClass = asyncHandler(async (req, res) => {
  const deleted = await ClassSection.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Class not found.");
  }
  return sendSuccess(res, 200, "Class deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  getClasses,
  getClassById,
  createClass,
  updateClass,
  deleteClass,
};
