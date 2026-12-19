const Result = require("../models/Result");
const Examination = require("../models/Examination");
const Student = require("../models/Student");
const Setting = require("../models/Setting");
const { computeOverallResult } = require("../utils/grading");
const { getActiveGradingScale } = require("./gradeController");
const { sendSuccess, sendError, sanitizeRegex, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");
const { resolveLinkedStudent, resolveLinkedTeacher } = require("../middleware/authMiddleware");

// GET /api/results
const getResults = asyncHandler(async (req, res) => {
  const examId = String(req.query.examId || "").trim();
  const className = String(req.query.className || "").trim();
  const subject = String(req.query.subject || "").trim();
  const studentId = String(req.query.studentId || "").trim();
  const publishedParam = String(req.query.published || "").trim();
  const search = String(req.query.search || "").trim();

  const filter = {};

  // Students only see their own published results
  if (req.user.role === "Student") {
    const linked = await resolveLinkedStudent(req.user);
    if (!linked) {
      return sendSuccess(res, 200, "No published results found", [], { results: [] });
    }
    filter.published = true;
    filter.$or = [{ studentId: String(linked._id) }, { studentCode: linked.studentId }];
  } else if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (teacher && Array.isArray(teacher.assignedClasses) && teacher.assignedClasses.length > 0) {
      filter.className = { $in: teacher.assignedClasses };
    }
    if (studentId) filter.studentId = studentId;
  } else if (studentId) {
    filter.studentId = studentId;
  }

  if (examId && examId !== "All") filter.examId = examId;
  if (className && className !== "All") {
    if (filter.className?.$in) {
      filter.className = filter.className.$in.includes(className) ? className : "__unauthorized__";
    } else {
      filter.className = className;
    }
  }
  if (subject && subject !== "All") {
    filter["marks.subjectName"] = new RegExp(`^${sanitizeRegex(subject)}$`, "i");
  }
  if (publishedParam === "true" && req.user.role !== "Student") filter.published = true;
  if (publishedParam === "false" && req.user.role !== "Student") filter.published = false;

  if (search) {
    const re = new RegExp(sanitizeRegex(search), "i");
    const searchClause = [
      { studentName: re },
      { studentCode: re },
      { examTitle: re },
      { rollNumber: re },
    ];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClause }];
      delete filter.$or;
    } else {
      filter.$or = searchClause;
    }
  }

  const docs = await Result.find(filter).sort({ createdAt: -1 });
  const results = docs.map((r) => r.toJSON());

  return sendSuccess(res, 200, "Results fetched successfully", results, { results });
});

// GET /api/results/:id
const getResultById = asyncHandler(async (req, res) => {
  const result = await Result.findById(req.params.id);
  if (!result) {
    return sendError(res, 404, "Result not found.");
  }

  if (req.user.role === "Student") {
    const linked = await resolveLinkedStudent(req.user);
    const isOwner =
      linked &&
      (result.studentId === String(linked._id) || result.studentCode === linked.studentId);
    if (!isOwner || !result.published) {
      return sendError(res, 403, "You are not authorized to view this result.");
    }
  } else if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (
      teacher &&
      Array.isArray(teacher.assignedClasses) &&
      teacher.assignedClasses.length > 0 &&
      !teacher.assignedClasses.includes(result.className)
    ) {
      return sendError(res, 403, "You are not assigned to this student's class.");
    }
  }

  const data = result.toJSON();
  return sendSuccess(res, 200, "Result fetched successfully", data, { result: data });
});

// GET /api/results/:id/sheet — printable official result sheet payload
const getResultSheet = asyncHandler(async (req, res) => {
  const [result, institutionDoc, scale] = await Promise.all([
    Result.findById(req.params.id),
    Setting.findOne({ key: "institution" }),
    getActiveGradingScale(),
  ]);

  if (!result) {
    return sendError(res, 404, "Result not found.");
  }

  if (req.user.role === "Student") {
    const linked = await resolveLinkedStudent(req.user);
    const isOwner =
      linked &&
      (result.studentId === String(linked._id) || result.studentCode === linked.studentId);
    if (!isOwner || !result.published) {
      return sendError(res, 403, "You can only access your own published result sheet.");
    }
  } else if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (
      teacher &&
      Array.isArray(teacher.assignedClasses) &&
      teacher.assignedClasses.length > 0 &&
      !teacher.assignedClasses.includes(result.className)
    ) {
      return sendError(res, 403, "You are not assigned to this student's class.");
    }
  }

  const student = await Student.findById(result.studentId).catch(() => null);
  const exam = await Examination.findById(result.examId).catch(() => null);

  const payload = {
    result: result.toJSON(),
    student: student ? student.toJSON() : null,
    examination: exam ? exam.toJSON() : null,
    institution: institutionDoc
      ? institutionDoc.toJSON()
      : {
          institutionName: "EduFlow Academy & Institute",
          tagline: "Excellence in Academic Assessment",
          address: "",
          email: "",
          phone: "",
          academicYear: exam?.academicYear || "2026-2027",
        },
    gradingScale: scale,
  };

  return sendSuccess(res, 200, "Result sheet fetched successfully", payload, payload);
});

// POST /api/results (create or update marks for examId + studentId)
const saveResult = asyncHandler(async (req, res) => {
  const { examId, studentId, marks, gradingScaleId } = req.body;

  const [exam, student, scale] = await Promise.all([
    Examination.findById(examId).catch(() => null),
    Student.findById(studentId).catch(() => null),
    getActiveGradingScale(gradingScaleId),
  ]);

  if (!exam || !student) {
    return sendError(res, 404, "Examination or student not found.");
  }

  // Enforce class authorization for Teachers
  if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (
      teacher &&
      Array.isArray(teacher.assignedClasses) &&
      teacher.assignedClasses.length > 0 &&
      !teacher.assignedClasses.includes(student.className)
    ) {
      return sendError(
        res,
        403,
        `You are not assigned to enter marks for ${student.className}.`
      );
    }
  }

  let computed;
  try {
    computed = computeOverallResult(marks, scale.rules);
  } catch (err) {
    return sendError(res, 400, err.message);
  }

  const existing = await Result.findOne({
    examId: String(exam._id),
    studentId: String(student._id),
  });

  // Teachers cannot modify already-published results
  if (existing && existing.published && req.user.role === "Teacher") {
    return sendError(
      res,
      403,
      "Published results cannot be modified by teachers. Ask an Admin to unpublish first."
    );
  }

  // Only Admins may publish results directly
  const isAdminUser = ["Super Admin", "Admin"].includes(req.user.role);
  const shouldPublish = isAdminUser
    ? Boolean(req.body.published ?? existing?.published ?? false)
    : existing?.published || false;

  let saved;
  if (existing) {
    Object.assign(existing, computed, {
      gradingScaleId: scale._id || "",
      gradingScaleName: scale.name,
      published: shouldPublish,
      publishedAt: shouldPublish
        ? existing.publishedAt || new Date().toISOString()
        : "",
      enteredBy: req.user.name,
      enteredById: String(req.user._id),
    });
    saved = await existing.save();
  } else {
    saved = await Result.create({
      examId: String(exam._id),
      examTitle: exam.title,
      studentId: String(student._id),
      studentCode: student.studentId,
      studentName: student.fullName,
      className: student.className,
      section: student.section,
      rollNumber: student.rollNumber,
      gradingScaleId: scale._id || "",
      gradingScaleName: scale.name,
      ...computed,
      published: shouldPublish,
      publishedAt: shouldPublish ? new Date().toISOString() : "",
      enteredBy: req.user.name,
      enteredById: String(req.user._id),
    });
  }

  const data = saved.toJSON();
  await logActivity({
    type: "result",
    title: `Marks recorded for ${student.fullName}`,
    description: `${exam.title}: ${computed.percentage}% (${computed.overallGrade}, GPA ${computed.gpa.toFixed(2)}).`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Marks saved & graded successfully", data, { result: data });
});

// PATCH / PUT /api/results/:id
const updateResult = asyncHandler(async (req, res) => {
  const existing = await Result.findById(req.params.id);
  if (!existing) {
    return sendError(res, 404, "Result not found.");
  }

  const isAdminUser = ["Super Admin", "Admin"].includes(req.user.role);

  if (existing.published && !isAdminUser) {
    return sendError(
      res,
      403,
      "Published results cannot be modified by teachers. Ask an Admin to unpublish first."
    );
  }

  if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (
      teacher &&
      Array.isArray(teacher.assignedClasses) &&
      teacher.assignedClasses.length > 0 &&
      !teacher.assignedClasses.includes(existing.className)
    ) {
      return sendError(res, 403, `You are not assigned to update marks for ${existing.className}.`);
    }
  }

  const updates = {};

  if (typeof req.body.published === "boolean") {
    if (!isAdminUser) {
      return sendError(res, 403, "Only Admins can publish or unpublish results.");
    }
    updates.published = req.body.published;
    updates.publishedAt = req.body.published ? new Date().toISOString() : "";
  }

  if (Array.isArray(req.body.marks)) {
    const scale = await getActiveGradingScale(req.body.gradingScaleId || existing.gradingScaleId);
    try {
      Object.assign(updates, computeOverallResult(req.body.marks, scale.rules));
      updates.gradingScaleId = scale._id || "";
      updates.gradingScaleName = scale.name;
    } catch (err) {
      return sendError(res, 400, err.message);
    }
  }

  updates.enteredBy = req.user.name;
  updates.enteredById = String(req.user._id);

  const updated = await Result.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  const data = updated.toJSON();

  if (typeof req.body.published === "boolean") {
    await logActivity({
      type: "result",
      title: req.body.published
        ? `Result published for ${data.studentName}`
        : `Result unpublished for ${data.studentName}`,
      description: `${data.examTitle} (${data.overallGrade}, GPA ${Number(data.gpa || 0).toFixed(2)})`,
      actor: req.user.name,
    });
  }

  return sendSuccess(res, 200, "Result updated successfully", data, { result: data });
});

// PATCH /api/results/:id/publish (Admin only quick toggle)
const togglePublishResult = asyncHandler(async (req, res) => {
  const existing = await Result.findById(req.params.id);
  if (!existing) {
    return sendError(res, 404, "Result not found.");
  }

  const nextPublished =
    typeof req.body.published === "boolean" ? req.body.published : !existing.published;

  existing.published = nextPublished;
  existing.publishedAt = nextPublished ? new Date().toISOString() : "";
  await existing.save();

  const data = existing.toJSON();
  await logActivity({
    type: "result",
    title: nextPublished
      ? `Result published: ${data.studentName}`
      : `Result unpublished: ${data.studentName}`,
    description: `${data.examTitle} (${data.overallGrade})`,
    actor: req.user.name,
  });

  return sendSuccess(
    res,
    200,
    nextPublished ? "Result published to student portal" : "Result unpublished",
    data,
    { result: data }
  );
});

// DELETE /api/results/:id
const deleteResult = asyncHandler(async (req, res) => {
  const deleted = await Result.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Result not found.");
  }
  return sendSuccess(res, 200, "Result deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  getResults,
  getResultById,
  getResultSheet,
  saveResult,
  updateResult,
  togglePublishResult,
  deleteResult,
};
