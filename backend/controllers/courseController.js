const Course = require("../models/Course");
const Teacher = require("../models/Teacher");
const { sendSuccess, sendError, sanitizeRegex, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");
const { resolveLinkedTeacher } = require("../middleware/authMiddleware");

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

// GET /api/courses
const getCourses = asyncHandler(async (req, res) => {
  const search = String(req.query.search || "").trim();
  const className = String(req.query.className || "").trim();
  const department = String(req.query.department || "").trim();

  const filter = {};
  if (search) {
    const re = new RegExp(sanitizeRegex(search), "i");
    filter.$or = [{ title: re }, { courseCode: re }, { teacherName: re }, { department: re }];
  }
  if (className && className !== "All") filter.className = className;
  if (department && department !== "All") filter.department = department;

  // Optionally scope assigned filter for teachers if requested
  if (req.query.assignedOnly === "true" && req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (teacher) {
      filter.teacherId = String(teacher._id);
    }
  }

  const docs = await Course.find(filter).sort({ createdAt: -1 });
  const courses = docs.map((c) => c.toJSON());

  return sendSuccess(res, 200, "Courses fetched successfully", courses, { courses });
});

// GET /api/courses/:id
const getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    return sendError(res, 404, "Course not found.");
  }
  const data = course.toJSON();
  return sendSuccess(res, 200, "Course fetched successfully", data, { course: data });
});

// POST /api/courses
const createCourse = asyncHandler(async (req, res) => {
  const courseCode = String(req.body.courseCode || "").trim().toUpperCase();
  const title = String(req.body.title || "").trim();
  const className = String(req.body.className || "").trim();

  let teacherName = String(req.body.teacherName || "").trim();
  if (req.body.teacherId && !teacherName) {
    const teacher = await Teacher.findById(req.body.teacherId).catch(() => null);
    if (teacher) teacherName = teacher.fullName;
  }

  const created = await Course.create({
    courseCode,
    title,
    description: req.body.description || "",
    credits: Number(req.body.credits || 3),
    department: req.body.department || "General",
    className,
    teacherId: req.body.teacherId || "",
    teacherName,
    subjects: parseList(req.body.subjects),
    enrolledCount: Number(req.body.enrolledCount || 0),
    status: req.body.status || "Active",
  });

  const data = created.toJSON();

  await logActivity({
    type: "course",
    title: `Course created: ${data.courseCode} - ${data.title}`,
    description: `Assigned to ${data.className} (${data.teacherName || "Unassigned"}).`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Course created successfully", data, { course: data });
});

// PATCH / PUT /api/courses/:id
const updateCourse = asyncHandler(async (req, res) => {
  const allowedFields = [
    "courseCode",
    "title",
    "description",
    "credits",
    "department",
    "className",
    "teacherId",
    "teacherName",
    "subjects",
    "enrolledCount",
    "status",
  ];
  const updates = {};
  allowedFields.forEach((f) => {
    if (req.body[f] !== undefined) {
      if (f === "subjects") updates[f] = parseList(req.body[f]);
      else if (f === "courseCode") updates[f] = String(req.body[f]).trim().toUpperCase();
      else updates[f] = req.body[f];
    }
  });

  if (updates.teacherId) {
    const teacher = await Teacher.findById(updates.teacherId).catch(() => null);
    if (teacher) updates.teacherName = teacher.fullName;
  }

  const updated = await Course.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    return sendError(res, 404, "Course not found.");
  }

  const data = updated.toJSON();

  await logActivity({
    type: "course",
    title: `Course updated: ${data.courseCode}`,
    description: `Updated syllabus/assignment for ${data.title}.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 200, "Course updated successfully", data, { course: data });
});

// DELETE /api/courses/:id
const deleteCourse = asyncHandler(async (req, res) => {
  const deleted = await Course.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Course not found.");
  }
  return sendSuccess(res, 200, "Course deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  getCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
};
