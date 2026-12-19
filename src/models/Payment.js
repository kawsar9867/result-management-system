import mongoose from "mongoose";

const PaymentSchema = new mongoose.Schema(
  {
    invoiceNo: { type: String, required: true, unique: true },
    studentId: { type: String, required: true },
    studentCode: { type: String, default: "" },
    studentName: { type: String, required: true },
    className: { type: String, required: true },
    feeType: {
      type: String,
      enum: ["Monthly Tuition", "Semester Fee", "Examination Fee", "Lab & Library", "Transport"],
      default: "Monthly Tuition",
    },
    monthOrTerm: { type: String, required: true },
    amount: { type: Number, required: true },
    paidAmount: { type: Number, default: 0 },
    dueDate: { type: String, required: true },
    paymentDate: { type: String, default: "" },
    paymentMethod: { type: String, default: "Pending" },
    status: {
      type: String,
      enum: ["Paid", "Unpaid", "Partial", "Overdue"],
      default: "Unpaid",
    },
    remarks: { type: String, default: "" },
  },
  { timestamps: true }
);

export default mongoose.models.Payment || mongoose.model("Payment", PaymentSchema);
