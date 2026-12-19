import mongoose from "mongoose";

const ResultSchema = new mongoose.Schema(
  {
    examId: { type: String, required: true },
    examTitle: { type: String, required: true },
    studentId: { type: String, required: true },
    studentCode: { type: String, default: "" },
    studentName: { type: String, required: true },
    className: { type: String, required: true },
    section: { type: String, default: "A" },
    rollNumber: { type: String, default: "" },
    marks: [
      {
        subjectName: String,
        obtainedMarks: Number,
        totalMarks: Number,
        grade: String,
        gpa: Number,
      },
    ],
    totalObtained: { type: Number, default: 0 },
    totalMax: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    gpa: { type: Number, default: 0 },
    overallGrade: { type: String, default: "F" },
    status: { type: String, enum: ["Pass", "Fail"], default: "Pass" },
    published: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.models.Result || mongoose.model("Result", ResultSchema);
