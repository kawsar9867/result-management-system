const mongoose = require("mongoose");

const SubjectSchema = new mongoose.Schema(
  {
    code: { type: String, required: [true, "Subject code is required"], unique: true, uppercase: true, trim: true },
    name: { type: String, required: [true, "Subject name is required"], trim: true },
    description: { type: String, default: "", trim: true },
    department: { type: String, default: "General", trim: true },
    className: { type: String, required: [true, "Class name is required"], trim: true },
    credits: { type: Number, default: 3, min: 1 },
    totalMarks: { type: Number, default: 100, min: 1 },
    passMarks: { type: Number, default: 33, min: 0 },
    teacherId: { type: String, default: "", trim: true },
    teacherName: { type: String, default: "", trim: true },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (_doc, ret) => {
        delete ret.__v;
        ret._id = String(ret._id);
        return ret;
      },
    },
  }
);

SubjectSchema.index({ className: 1, department: 1, status: 1 });
SubjectSchema.index({ teacherId: 1 });

module.exports = mongoose.model("Subject", SubjectSchema);
