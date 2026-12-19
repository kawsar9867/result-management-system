const mongoose = require("mongoose");

const PaymentSchema = new mongoose.Schema(
  {
    invoiceNo: { type: String, required: true, unique: true, trim: true },
    studentId: { type: String, required: [true, "Student ID is required"], trim: true },
    studentCode: { type: String, default: "", trim: true },
    studentName: { type: String, required: true, trim: true },
    className: { type: String, required: true, trim: true },
    feeType: {
      type: String,
      enum: ["Monthly Tuition", "Semester Fee", "Examination Fee", "Lab & Library", "Transport"],
      default: "Monthly Tuition",
    },
    monthOrTerm: { type: String, required: true, trim: true },
    amount: { type: Number, required: true, min: [0.01, "Amount must be positive"] },
    paidAmount: { type: Number, default: 0, min: 0 },
    dueDate: { type: String, required: true },
    paymentDate: { type: String, default: "" },
    paymentMethod: { type: String, default: "Pending", trim: true },
    status: {
      type: String,
      enum: ["Paid", "Unpaid", "Partial", "Overdue"],
      default: "Unpaid",
    },
    remarks: { type: String, default: "", trim: true },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.__v;
        ret._id = String(ret._id);
        ret.balance = Math.max(0, Number(ret.amount || 0) - Number(ret.paidAmount || 0));
        return ret;
      },
    },
  }
);

PaymentSchema.index({ studentId: 1, status: 1 });
PaymentSchema.index({ className: 1, feeType: 1 });

module.exports = mongoose.model("Payment", PaymentSchema);
