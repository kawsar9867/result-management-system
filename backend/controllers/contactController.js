const ContactMessage = require("../models/ContactMessage");
const { sendSuccess, sendError, asyncHandler } = require("../utils/apiResponse");

// POST /api/contact (public, rate-limited)
const submitContactMessage = asyncHandler(async (req, res) => {
  const created = await ContactMessage.create({
    name: String(req.body.name || "").trim(),
    email: String(req.body.email || "").trim().toLowerCase(),
    subject: String(req.body.subject || "").trim(),
    message: String(req.body.message || "").trim(),
  });

  return sendSuccess(
    res,
    201,
    "Your message has been received. Our team will review it shortly.",
    { _id: String(created._id), createdAt: created.createdAt }
  );
});

// GET /api/contact (Admin only)
const getContactMessages = asyncHandler(async (_req, res) => {
  const docs = await ContactMessage.find().sort({ createdAt: -1 }).limit(100);
  const messages = docs.map((m) => m.toJSON());
  return sendSuccess(res, 200, "Contact messages fetched successfully", messages, { messages });
});

// DELETE /api/contact/:id (Admin only)
const deleteContactMessage = asyncHandler(async (req, res) => {
  const deleted = await ContactMessage.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Contact message not found.");
  }
  return sendSuccess(res, 200, "Contact message deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  submitContactMessage,
  getContactMessages,
  deleteContactMessage,
};
