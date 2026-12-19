import mongoose from "mongoose";

const ExaminationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    examType: {
      type: String,
      enum: ["Midterm", "Final", "Unit Test", "Practical"],
      default: "Midterm",
    },
    className: { type: String, required: true },
    section: { type: String, default: "All" },
    academicYear: { type: String, default: "2026-2027" },
    startDate: { type: String, required: true },
    endDate: { type: String, required: true },
    status: {
      type: String,
      enum: ["Scheduled", "Ongoing", "Completed", "Published"],
      default: "Scheduled",
    },
    subjects: [
      {
        subjectName: String,
        date: String,
        startTime: String,
        totalMarks: { type: Number, default: 100 },
        passingMarks: { type: Number, default: 40 },
        room: String,
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.models.Examination ||
  mongoose.model("Examination", ExaminationSchema);
