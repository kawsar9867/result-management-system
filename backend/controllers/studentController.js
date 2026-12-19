const Student = require("../models/Student");
const { sendSuccess, sendError, sanitizeRegex, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");
const { resolveLinkedStudent, resolveLinkedTeacher } = require("../middleware/authMiddleware");

// GET /api/students
const getStudents = asyncHandler(async (req, res) => {
  const search = String(req.query.search || "").trim();
  const className = String(req.query.className || "").trim();
  const department = String(req.query.department || "").trim();
  const section = String(req.query.section || "").trim();
  const status = String(req.query.status || "").trim();
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.max(1, Math.min(100, Number(req.query.limit || 10)));

  const filter = {};

  // Students may only view their own profile record
  if (req.user.role === "Student") {
    const linked = await resolveLinkedStudent(req.user);
    if (!linked) {
      return sendSuccess(res, 200, "No student profile linked", [], {
        students: [],
        total: 0,
        page,
        limit,
        totalPages: 1,
      });
    }
    filter._id = linked._id;
  }

  // Teachers are scoped to their assigned classes when assignedClasses exist
  if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (teacher && Array.isArray(teacher.assignedClasses) && teacher.assignedClasses.length > 0) {
      filter.className = { $in: teacher.assignedClasses };
    }
  }

  if (search) {
    const re = new RegExp(sanitizeRegex(search), "i");
    filter.$or = [
      { fullName: re },
      { studentId: re },
      { email: re },
      { rollNumber: re },
      { department: re },
    ];
  }
  if (className && className !== "All") {
    if (filter.className?.$in) {
      filter.className = filter.className.$in.includes(className) ? className : "__unauthorized__";
    } else {
      filter.className = className;
    }
  }
  if (department && department !== "All") filter.department = department;
  if (section && section !== "All") filter.section = section;
  if (status && status !== "All") filter.status = status;

  const [total, docs] = await Promise.all([
    Student.countDocuments(filter),
    Student.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
  ]);

  const students = docs.map((s) => s.toJSON());
  const totalPages = Math.max(1, Math.ceil(total / limit));

  return sendSuccess(res, 200, "Students fetched successfully", students, {
    students,
    total,
    page,
    limit,
    totalPages,
  });
});

// GET /api/students/profile (logged-in student's own profile)
const getMyStudentProfile = asyncHandler(async (req, res) => {
  const student = await resolveLinkedStudent(req.user);
  if (!student) {
    return sendError(res, 404, "No student profile is linked to this account.");
  }
  const data = student.toJSON();
  return sendSuccess(res, 200, "Student profile fetched successfully", data, { student: data });
});

// GET /api/students/:id
const getStudentById = asyncHandler(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) {
    return sendError(res, 404, "Student not found.");
  }

  if (req.user.role === "Student") {
    const linked = await resolveLinkedStudent(req.user);
    if (!linked || String(linked._id) !== String(student._id)) {
      return sendError(res, 403, "You can only view your own student profile.");
    }
  } else if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (
      teacher &&
      Array.isArray(teacher.assignedClasses) &&
      teacher.assignedClasses.length > 0 &&
      !teacher.assignedClasses.includes(student.className)
    ) {
      return sendError(res, 403, "You are not assigned to this student's class.");
    }
  }

  const data = student.toJSON();
  return sendSuccess(res, 200, "Student fetched successfully", data, { student: data });
});

// POST /api/students
const createStudent = asyncHandler(async (req, res) => {
  const fullName = String(req.body.fullName || "").trim();
  const email = String(req.body.email || "").trim().toLowerCase();
  const phone = String(req.body.phone || "").trim();
  const className = String(req.body.className || "").trim();

  const totalCount = await Student.countDocuments();
  let studentId = String(req.body.studentId || "").trim();
  if (!studentId) {
    let seq = totalCount + 1;
    studentId = `STU-${new Date().getFullYear()}-${String(seq).padStart(3, "0")}`;
    while (await Student.exists({ studentId })) {
      seq += 1;
      studentId = `STU-${new Date().getFullYear()}-${String(seq).padStart(3, "0")}`;
    }
  }

  const existing = await Student.findOne({ $or: [{ studentId }, { email }] });
  if (existing) {
    return sendError(res, 409, "A student with this student ID or email already exists.");
  }

  const section = String(req.body.section || "A").trim();
  const admissionDate =
    req.body.admissionDate || req.body.enrollmentDate || new Date().toISOString().split("T")[0];

  const created = await Student.create({
    userId: req.body.userId || null,
    studentId,
    fullName,
    email,
    phone,
    dateOfBirth: req.body.dateOfBirth || "",
    gender: req.body.gender || "Male",
    address: req.body.address || "",
    fatherName: req.body.fatherName || "",
    motherName: req.body.motherName || "",
    department: req.body.department || "General Studies",
    className,
    section,
    rollNumber:
      req.body.rollNumber ||
      `${className.replace(/\D/g, "") || "10"}${section}-${String(totalCount + 1).padStart(2, "0")}`,
    admissionDate,
    enrollmentDate: admissionDate,
    profileImage: req.body.profileImage || "",
    status: req.body.status || "Active",
  });

  const data = created.toJSON();

  await logActivity({
    type: "student",
    title: `New student registered: ${data.fullName}`,
    description: `${data.studentId} enrolled in ${data.className} - Section ${data.section}.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Student created successfully", data, { student: data });
});

// PATCH / PUT /api/students/:id
const updateStudent = asyncHandler(async (req, res) => {
  const allowedFields = [
    "studentId",
    "fullName",
    "email",
    "phone",
    "dateOfBirth",
    "gender",
    "address",
    "fatherName",
    "motherName",
    "department",
    "className",
    "section",
    "rollNumber",
    "admissionDate",
    "enrollmentDate",
    "profileImage",
    "status",
  ];

  const updates = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  });
  if (updates.enrollmentDate && !updates.admissionDate) {
    updates.admissionDate = updates.enrollmentDate;
  }
  if (updates.admissionDate && !updates.enrollmentDate) {
    updates.enrollmentDate = updates.admissionDate;
  }

  const updated = await Student.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    return sendError(res, 404, "Student not found.");
  }

  const data = updated.toJSON();

  await logActivity({
    type: "student",
    title: `Student profile updated: ${data.fullName}`,
    description: `Updated details for ${data.studentId}.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 200, "Student updated successfully", data, { student: data });
});

// DELETE /api/students/:id
const deleteStudent = asyncHandler(async (req, res) => {
  const deleted = await Student.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Student not found.");
  }

  await logActivity({
    type: "student",
    title: `Student record removed: ${deleted.fullName}`,
    description: `Deleted ${deleted.studentId} from records.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 200, "Student deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  getStudents,
  getMyStudentProfile,
  getStudentById,
  createStudent,
  updateStudent,
  deleteStudent,
};
