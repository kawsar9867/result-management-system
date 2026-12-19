const mongoose = require("mongoose");

const StudentSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    studentId: { type: String, required: true, unique: true, trim: true },
    fullName: { type: String, required: [true, "Full name is required"], trim: true },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    phone: { type: String, required: [true, "Phone number is required"], trim: true },
    dateOfBirth: { type: String, default: "" },
    gender: { type: String, enum: ["Male", "Female", "Other"], default: "Male" },
    address: { type: String, default: "", trim: true },
    fatherName: { type: String, default: "", trim: true },
    motherName: { type: String, default: "", trim: true },
    department: { type: String, default: "General Studies", trim: true },
    className: { type: String, required: [true, "Class name is required"], trim: true },
    section: { type: String, default: "A", trim: true },
    rollNumber: { type: String, default: "", trim: true },
    admissionDate: { type: String, default: "" },
    enrollmentDate: { type: String, default: "" },
    profileImage: { type: String, default: "" },
    status: {
      type: String,
      enum: ["Active", "Inactive", "Graduated", "Suspended"],
      default: "Active",
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        ret._id = String(ret._id);
        if (!ret.enrollmentDate && ret.admissionDate) ret.enrollmentDate = ret.admissionDate;
        if (!ret.admissionDate && ret.enrollmentDate) ret.admissionDate = ret.enrollmentDate;
        return ret;
      },
    },
  }
);

StudentSchema.pre("save", function (next) {
  if (!this.enrollmentDate && this.admissionDate) this.enrollmentDate = this.admissionDate;
  if (!this.admissionDate && this.enrollmentDate) this.admissionDate = this.enrollmentDate;
  if (!this.admissionDate && !this.enrollmentDate) {
    const today = new Date().toISOString().split("T")[0];
    this.admissionDate = today;
    this.enrollmentDate = today;
  }
  next();
});

StudentSchema.index({ className: 1, section: 1, status: 1 });
StudentSchema.index({ department: 1 });
StudentSchema.index({ fullName: "text", studentId: "text", email: "text", rollNumber: "text" });

module.exports = mongoose.model("Student", StudentSchema);
