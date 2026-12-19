const mongoose = require("mongoose");

const ResultSchema = new mongoose.Schema(
  {
    examId: { type: String, required: [true, "Examination ID is required"], trim: true },
    examTitle: { type: String, required: true, trim: true },
    studentId: { type: String, required: [true, "Student ID is required"], trim: true },
    studentCode: { type: String, default: "", trim: true },
    studentName: { type: String, required: true, trim: true },
    className: { type: String, required: true, trim: true },
    section: { type: String, default: "A", trim: true },
    rollNumber: { type: String, default: "", trim: true },
    gradingScaleId: { type: String, default: "" },
    gradingScaleName: { type: String, default: "Standard 5.00 GPA" },
    marks: [
      {
        subjectName: { type: String, required: true },
        subjectCode: { type: String, default: "" },
        obtainedMarks: { type: Number, required: true, min: 0 },
        totalMarks: { type: Number, required: true, min: 1 },
        percentage: { type: Number, default: 0 },
        grade: { type: String, default: "F" },
        gpa: { type: Number, default: 0 },
        isPass: { type: Boolean, default: true },
      },
    ],
    totalObtained: { type: Number, default: 0 },
    totalMax: { type: Number, default: 0 },
    percentage: { type: Number, default: 0 },
    gpa: { type: Number, default: 0 },
    overallGrade: { type: String, default: "F" },
    failedSubjects: { type: [String], default: [] },
    status: { type: String, enum: ["Pass", "Fail"], default: "Pass" },
    published: { type: Boolean, default: false },
    publishedAt: { type: String, default: "" },
    enteredBy: { type: String, default: "" },
    enteredById: { type: String, default: "" },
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

ResultSchema.index({ examId: 1, studentId: 1 }, { unique: true });
ResultSchema.index({ studentId: 1, published: 1 });
ResultSchema.index({ className: 1, published: 1 });
ResultSchema.index({ "marks.subjectName": 1 });

module.exports = mongoose.model("Result", ResultSchema);
