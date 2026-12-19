const Notice = require("../models/Notice");
const { sendSuccess, sendError, sanitizeRegex, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");

// GET /api/notices
const getNotices = asyncHandler(async (req, res) => {
  const category = String(req.query.category || "").trim();
  const search = String(req.query.search || "").trim();

  const filter = {};
  if (req.user.role === "Student") {
    filter.audience = { $in: ["All", "Students"] };
  } else if (req.user.role === "Teacher") {
    filter.audience = { $in: ["All", "Teachers", "Staff"] };
  }
  if (category && category !== "All") filter.category = category;
  if (search) {
    const re = new RegExp(sanitizeRegex(search), "i");
    filter.$or = [{ title: re }, { content: re }];
  }

  const docs = await Notice.find(filter).sort({ isPinned: -1, publishDate: -1 });
  const notices = docs.map((n) => n.toJSON());

  return sendSuccess(res, 200, "Notices fetched successfully", notices, { notices });
});

// GET /api/notices/:id
const getNoticeById = asyncHandler(async (req, res) => {
  const notice = await Notice.findById(req.params.id);
  if (!notice) {
    return sendError(res, 404, "Notice not found.");
  }
  if (req.user.role === "Student" && !["All", "Students"].includes(notice.audience)) {
    return sendError(res, 403, "You are not authorized to view this notice.");
  }
  if (
    req.user.role === "Teacher" &&
    !["All", "Teachers", "Staff"].includes(notice.audience)
  ) {
    return sendError(res, 403, "You are not authorized to view this notice.");
  }
  const data = notice.toJSON();
  return sendSuccess(res, 200, "Notice fetched successfully", data, { notice: data });
});

// POST /api/notices
const createNotice = asyncHandler(async (req, res) => {
  const created = await Notice.create({
    title: String(req.body.title || "").trim(),
    content: String(req.body.content || "").trim(),
    category: req.body.category || "General",
    priority: req.body.priority || "Normal",
    isPinned: Boolean(req.body.isPinned),
    publishDate: req.body.publishDate || new Date().toISOString().split("T")[0],
    expiryDate: req.body.expiryDate || "",
    audience: req.body.audience || "All",
    authorName: req.user.name,
    authorId: String(req.user._id),
  });

  const data = created.toJSON();

  await logActivity({
    type: "notice",
    title: `Notice posted: ${data.title}`,
    description: `Category: ${data.category} (${data.audience}).`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Notice published successfully", data, { notice: data });
});

// PATCH / PUT /api/notices/:id
const updateNotice = asyncHandler(async (req, res) => {
  const allowedFields = [
    "title",
    "content",
    "category",
    "priority",
    "isPinned",
    "publishDate",
    "expiryDate",
    "audience",
  ];
  const updates = {};
  allowedFields.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  const updated = await Notice.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    return sendError(res, 404, "Notice not found.");
  }

  const data = updated.toJSON();
  return sendSuccess(res, 200, "Notice updated successfully", data, { notice: data });
});

// DELETE /api/notices/:id
const deleteNotice = asyncHandler(async (req, res) => {
  const deleted = await Notice.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Notice not found.");
  }
  return sendSuccess(res, 200, "Notice deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  getNotices,
  getNoticeById,
  createNotice,
  updateNotice,
  deleteNotice,
};
