const Payment = require("../models/Payment");
const Student = require("../models/Student");
const { sendSuccess, sendError, sanitizeRegex, asyncHandler } = require("../utils/apiResponse");
const { logActivity } = require("../utils/activityLogger");
const { resolveLinkedStudent } = require("../middleware/authMiddleware");

// GET /api/payments
const getPayments = asyncHandler(async (req, res) => {
  const status = String(req.query.status || "").trim();
  const feeType = String(req.query.feeType || "").trim();
  const studentId = String(req.query.studentId || "").trim();
  const search = String(req.query.search || "").trim();

  const filter = {};

  // Students only view their own payments
  if (req.user.role === "Student") {
    const linked = await resolveLinkedStudent(req.user);
    if (!linked) {
      return sendSuccess(res, 200, "No payment records found", [], {
        payments: [],
        totalRevenue: 0,
        pendingAmount: 0,
        outstandingBalance: 0,
      });
    }
    filter.$or = [{ studentId: String(linked._id) }, { studentCode: linked.studentId }];
  } else if (studentId) {
    filter.studentId = studentId;
  }

  if (status && status !== "All") filter.status = status;
  if (feeType && feeType !== "All") filter.feeType = feeType;
  if (search) {
    const re = new RegExp(sanitizeRegex(search), "i");
    const searchClause = [{ studentName: re }, { invoiceNo: re }, { studentCode: re }];
    if (filter.$or) {
      filter.$and = [{ $or: filter.$or }, { $or: searchClause }];
      delete filter.$or;
    } else {
      filter.$or = searchClause;
    }
  }

  const docs = await Payment.find(filter).sort({ createdAt: -1 });
  const payments = docs.map((p) => p.toJSON());

  const totalRevenue = payments.reduce((sum, p) => sum + Number(p.paidAmount || 0), 0);
  const pendingAmount = payments.reduce(
    (sum, p) => sum + Math.max(0, Number(p.amount || 0) - Number(p.paidAmount || 0)),
    0
  );

  return sendSuccess(res, 200, "Payments fetched successfully", payments, {
    payments,
    totalRevenue,
    pendingAmount,
    outstandingBalance: pendingAmount,
  });
});

// GET /api/payments/:id
const getPaymentById = asyncHandler(async (req, res) => {
  const payment = await Payment.findById(req.params.id);
  if (!payment) {
    return sendError(res, 404, "Payment record not found.");
  }

  if (req.user.role === "Student") {
    const linked = await resolveLinkedStudent(req.user);
    const isOwner =
      linked &&
      (payment.studentId === String(linked._id) || payment.studentCode === linked.studentId);
    if (!isOwner) {
      return sendError(res, 403, "You can only view your own payment records.");
    }
  }

  const data = payment.toJSON();
  return sendSuccess(res, 200, "Payment fetched successfully", data, { payment: data });
});

// POST /api/payments
const createPayment = asyncHandler(async (req, res) => {
  const student = req.body.studentId
    ? await Student.findById(req.body.studentId).catch(() => null)
    : null;

  const amount = Number(req.body.amount || 0);
  const paidAmount = Number(req.body.paidAmount || 0);

  if ((!student && !req.body.studentName) || !Number.isFinite(amount) || amount <= 0) {
    return sendError(res, 400, "Valid student and positive fee amount are required.");
  }
  if (!Number.isFinite(paidAmount) || paidAmount < 0) {
    return sendError(res, 400, "Paid amount cannot be negative.");
  }

  const count = await Payment.countDocuments();
  let invoiceNo = String(req.body.invoiceNo || "").trim();
  if (!invoiceNo) {
    let seq = 1001 + count;
    invoiceNo = `INV-${new Date().getFullYear()}-${seq}`;
    while (await Payment.exists({ invoiceNo })) {
      seq += 1;
      invoiceNo = `INV-${new Date().getFullYear()}-${seq}`;
    }
  }

  let status = req.body.status;
  if (!status) {
    if (paidAmount >= amount) status = "Paid";
    else if (paidAmount > 0) status = "Partial";
    else status = "Unpaid";
  }

  const created = await Payment.create({
    invoiceNo,
    studentId: student ? String(student._id) : String(req.body.studentId || "manual"),
    studentCode: student?.studentId || req.body.studentCode || "",
    studentName: student?.fullName || String(req.body.studentName || "").trim(),
    className: student?.className || req.body.className || "Grade 10",
    feeType: req.body.feeType || "Monthly Tuition",
    monthOrTerm: String(req.body.monthOrTerm || "Current Term").trim(),
    amount,
    paidAmount,
    dueDate: req.body.dueDate || new Date().toISOString().split("T")[0],
    paymentDate:
      paidAmount > 0 ? req.body.paymentDate || new Date().toISOString().split("T")[0] : "",
    paymentMethod: paidAmount > 0 ? req.body.paymentMethod || "Online Portal" : "Pending",
    status,
    remarks: req.body.remarks || "",
  });

  const data = created.toJSON();

  await logActivity({
    type: "payment",
    title: `Fee invoice ${data.invoiceNo} created (${data.status})`,
    description: `${data.studentName} - $${data.amount} (${data.feeType}).`,
    actor: req.user.name,
  });

  return sendSuccess(res, 201, "Fee invoice created successfully", data, { payment: data });
});

// PATCH / PUT /api/payments/:id
const updatePayment = asyncHandler(async (req, res) => {
  const existing = await Payment.findById(req.params.id);
  if (!existing) {
    return sendError(res, 404, "Payment record not found.");
  }

  const amount = Number(req.body.amount ?? existing.amount);
  const paidAmount = Number(req.body.paidAmount ?? existing.paidAmount);
  if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(paidAmount) || paidAmount < 0) {
    return sendError(res, 400, "Fee amount must be positive and paid amount cannot be negative.");
  }

  let status = req.body.status;
  if (!status) {
    if (paidAmount >= amount) status = "Paid";
    else if (paidAmount > 0) status = "Partial";
    else status = "Unpaid";
  }

  const allowedFields = [
    "feeType",
    "monthOrTerm",
    "dueDate",
    "paymentMethod",
    "remarks",
    "className",
    "studentName",
  ];
  const updates = {
    amount,
    paidAmount,
    status,
    paymentDate:
      paidAmount > 0
        ? req.body.paymentDate || existing.paymentDate || new Date().toISOString().split("T")[0]
        : "",
  };
  allowedFields.forEach((f) => {
    if (req.body[f] !== undefined) updates[f] = req.body[f];
  });

  const updated = await Payment.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });
  const data = updated.toJSON();

  await logActivity({
    type: "payment",
    title: `Payment ${data.invoiceNo} updated to ${data.status}`,
    description: `${data.studentName} paid $${data.paidAmount} of $${data.amount}.`,
    actor: req.user.name,
  });

  return sendSuccess(res, 200, "Payment updated successfully", data, { payment: data });
});

// DELETE /api/payments/:id
const deletePayment = asyncHandler(async (req, res) => {
  const deleted = await Payment.findByIdAndDelete(req.params.id);
  if (!deleted) {
    return sendError(res, 404, "Payment record not found.");
  }
  return sendSuccess(res, 200, "Payment record deleted successfully", { _id: String(deleted._id) });
});

module.exports = {
  getPayments,
  getPaymentById,
  createPayment,
  updatePayment,
  deletePayment,
};
