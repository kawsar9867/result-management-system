const Attendance = require("../models/Attendance");
const { sendSuccess, sendError, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");
const { resolveLinkedStudent, resolveLinkedTeacher } = require("../middleware/authMiddleware");

// GET /api/attendance
const getAttendance = asyncHandler(async (req, res) => {
  const date = String(req.query.date || "").trim();
  const className = String(req.query.className || "").trim();
  const section = String(req.query.section || "").trim();
  const studentIdQuery = String(req.query.studentId || "").trim();

  const filter = {};
  if (date) filter.date = date;
  if (className && className !== "All") filter.className = className;
  if (section && section !== "All") filter.section = section;

  let scopedStudentId = studentIdQuery;

  // Students can only view their own attendance records
  if (req.user.role === "Student") {
    const linked = await resolveLinkedStudent(req.user);
    if (!linked) {
      return sendSuccess(res, 200, "No attendance records found", [], {
        attendance: [],
        summary: { totalMarks: 0, present: 0, absent: 0, late: 0, leave: 0, attendanceRate: 0 },
      });
    }
    scopedStudentId = String(linked._id);
    filter["records.studentId"] = { $in: [scopedStudentId, linked.studentId] };
  } else if (scopedStudentId) {
    filter["records.studentId"] = scopedStudentId;
  }

  const docs = await Attendance.find(filter).sort({ date: -1 });
  let sheets = docs.map((s) => s.toJSON());

  if (scopedStudentId) {
    sheets = sheets
      .map((sheet) => ({
        ...sheet,
        records: (sheet.records || []).filter(
          (r) => r.studentId === scopedStudentId || r.studentCode === scopedStudentId
        ),
      }))
      .filter((sheet) => sheet.records.length > 0);
  }

  let totalMarks = 0;
  let present = 0;
  let absent = 0;
  let late = 0;
  let leave = 0;

  sheets.forEach((sheet) => {
    (sheet.records || []).forEach((rec) => {
      totalMarks += 1;
      if (rec.status === "Present") present += 1;
      else if (rec.status === "Absent") absent += 1;
      else if (rec.status === "Late") late += 1;
      else if (rec.status === "Leave") leave += 1;
    });
  });

  const attendanceRate =
    totalMarks > 0 ? Number((((present + late) / totalMarks) * 100).toFixed(1)) : 0;
  const summary = { totalMarks, present, absent, late, leave, attendanceRate };

  return sendSuccess(res, 200, "Attendance fetched successfully", sheets, {
    attendance: sheets,
    summary,
  });
});

// GET /api/attendance/:id
const getAttendanceById = asyncHandler(async (req, res) => {
  const sheet = await Attendance.findById(req.params.id);
  if (!sheet) {
    return sendError(res, 404, "Attendance record not found.");
  }

  const data = sheet.toJSON();
  if (req.user.role === "Student") {
    const linked = await resolveLinkedStudent(req.user);
    if (!linked) {
      return sendError(res, 403, "Access denied.");
    }
    const ownRecords = (data.records || []).filter(
      (r) => r.studentId === String(linked._id) || r.studentCode === linked.studentId
    );
    if (ownRecords.length === 0) {
      return sendError(res, 403, "You can only view your own attendance records.");
    }
    data.records = ownRecords;
  }

  return sendSuccess(res, 200, "Attendance fetched successfully", data, { attendance: data });
});

// POST /api/attendance (upsert by date + className + section)
const markAttendance = asyncHandler(async (req, res) => {
  const date = String(req.body.date || "").trim();
  const className = String(req.body.className || "").trim();
  const section = String(req.body.section || "A").trim();
  const records = Array.isArray(req.body.records) ? req.body.records : [];

  if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    if (
      teacher &&
      Array.isArray(teacher.assignedClasses) &&
      teacher.assignedClasses.length > 0 &&
      !teacher.assignedClasses.includes(className)
    ) {
      return sendError(res, 403, `You are not assigned to mark attendance for ${className}.`);
    }
  }

  const saved = await Attendance.findOneAndUpdate(
    { date, className, section },
    {
      date,
      className,
      section,
      records,
      markedBy: req.user.name,
      markedById: String(req.user._id),
    },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );

  const data = saved.toJSON();

  await logActivity({
    type: "attendance",
    title: `Attendance recorded for ${className} - ${section}`,
    description: `Marked ${records.length} students for ${date}.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Attendance saved successfully", data, { attendance: data });
});

// PATCH / PUT /api/attendance/:id
const updateAttendance = asyncHandler(async (req, res) => {
  const updates = {};
  if (req.body.date) updates.date = String(req.body.date).trim();
  if (req.body.className) updates.className = String(req.body.className).trim();
  if (req.body.section) updates.section = String(req.body.section).trim();
  if (Array.isArray(req.body.records)) updates.records = req.body.records;
  updates.markedBy = req.user.name;
  updates.markedById = String(req.user._id);

  const existing = await Attendance.findById(req.params.id);
  if (!existing) {
    return sendError(res, 404, "Attendance record not found.");
  }

  if (req.user.role === "Teacher") {
    const teacher = await resolveLinkedTeacher(req.user);
    const targetClass = updates.className || existing.className;
    if (
      teacher &&
      Array.isArray(teacher.assignedClasses) &&
      teacher.assignedClasses.length > 0 &&
      (!teacher.assignedClasses.includes(existing.className) || !teacher.assignedClasses.includes(targetClass))
    ) {
      return sendError(res, 403, `You are not assigned to update attendance for ${targetClass}.`);
    }
  }

  const updated = await Attendance.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  const data = updated.toJSON();
  return sendSuccess(res, 200, "Attendance updated successfully", data, { attendance: data });
});

// DELETE /api/attendance/:id
const deleteAttendance = asyncHandler(async (req, res) => {
  const deleted = await Attendance.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Attendance record not found.");
  }
  return sendSuccess(res, 200, "Attendance record deleted successfully", {
    _id: String(deleted._id),
  });
});

module.exports = {
  getAttendance,
  getAttendanceById,
  markAttendance,
  updateAttendance,
  deleteAttendance,
};
