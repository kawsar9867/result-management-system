const Teacher = require("../models/Teacher");
const { sendSuccess, sendError, sanitizeRegex, asyncHandler } = require("../utils/apiResponse");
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

// GET /api/teachers
const getTeachers = asyncHandler(async (req, res) => {
  const search = String(req.query.search || "").trim();
  const status = String(req.query.status || "").trim();

  const filter = {};
  if (search) {
    const re = new RegExp(sanitizeRegex(search), "i");
    filter.$or = [
      { fullName: re },
      { teacherId: re },
      { email: re },
      { specialization: re },
      { subjects: re },
    ];
  }
  if (status && status !== "All") filter.status = status;

  const docs = await Teacher.find(filter).sort({ createdAt: -1 });
  const teachers = docs.map((t) => t.toJSON());

  return sendSuccess(res, 200, "Teachers fetched successfully", teachers, { teachers });
});

// GET /api/teachers/:id
const getTeacherById = asyncHandler(async (req, res) => {
  const teacher = await Teacher.findById(req.params.id);
  if (!teacher) {
    return sendError(res, 404, "Teacher not found.");
  }
  const data = teacher.toJSON();
  return sendSuccess(res, 200, "Teacher fetched successfully", data, { teacher: data });
});

// POST /api/teachers
const createTeacher = asyncHandler(async (req, res) => {
  const count = await Teacher.countDocuments();
  let teacherId = String(req.body.teacherId || "").trim();
  if (!teacherId) {
    let seq = count + 1;
    teacherId = `TCH-${new Date().getFullYear()}-${String(seq).padStart(3, "0")}`;
    while (await Teacher.exists({ teacherId })) {
      seq += 1;
      teacherId = `TCH-${new Date().getFullYear()}-${String(seq).padStart(3, "0")}`;
    }
  }

  const created = await Teacher.create({
    userId: req.body.userId || null,
    teacherId,
    fullName: String(req.body.fullName || "").trim(),
    email: String(req.body.email || "").trim().toLowerCase(),
    phone: String(req.body.phone || "").trim(),
    qualification: req.body.qualification || "",
    specialization: req.body.specialization || "",
    subjects: parseList(req.body.subjects),
    assignedClasses: parseList(req.body.assignedClasses),
    assignedCourses: parseList(req.body.assignedCourses),
    joinDate: req.body.joinDate || new Date().toISOString().split("T")[0],
    experienceYears: Number(req.body.experienceYears || 1),
    salary: Number(req.body.salary || 0),
    address: req.body.address || "",
    profileImage: req.body.profileImage || "",
    status: req.body.status || "Active",
    performanceScore: Number(req.body.performanceScore || 90),
  });

  const data = created.toJSON();

  await logActivity({
    type: "teacher",
    title: `New faculty joined: ${data.fullName}`,
    description: `${data.teacherId} assigned to ${data.subjects.join(", ") || "General"}.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Teacher created successfully", data, { teacher: data });
});

// PATCH / PUT /api/teachers/:id
const updateTeacher = asyncHandler(async (req, res) => {
  const allowedFields = [
    "teacherId",
    "fullName",
    "email",
    "phone",
    "qualification",
    "specialization",
    "subjects",
    "assignedClasses",
    "assignedCourses",
    "joinDate",
    "experienceYears",
    "salary",
    "address",
    "profileImage",
    "status",
    "performanceScore",
  ];

  const updates = {};
  allowedFields.forEach((f) => {
    if (req.body[f] !== undefined) {
      if (["subjects", "assignedClasses", "assignedCourses"].includes(f)) {
        updates[f] = parseList(req.body[f]);
      } else {
        updates[f] = req.body[f];
      }
    }
  });

  const updated = await Teacher.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    return sendError(res, 404, "Teacher not found.");
  }

  const data = updated.toJSON();

  await logActivity({
    type: "teacher",
    title: `Teacher profile updated: ${data.fullName}`,
    description: `Updated assignments for ${data.teacherId}.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 200, "Teacher updated successfully", data, { teacher: data });
});

// DELETE /api/teachers/:id
const deleteTeacher = asyncHandler(async (req, res) => {
  const deleted = await Teacher.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Teacher not found.");
  }

  await logActivity({
    type: "teacher",
    title: `Teacher profile removed: ${deleted.fullName}`,
    description: `Removed ${deleted.teacherId}.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 200, "Teacher deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  getTeachers,
  getTeacherById,
  createTeacher,
  updateTeacher,
  deleteTeacher,
};
