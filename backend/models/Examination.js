const mongoose = require("mongoose");

const ExaminationSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Examination title is required"], trim: true },
    examType: {
      type: String,
      enum: ["Midterm", "Final", "Unit Test", "Practical"],
      default: "Midterm",
    },
    className: { type: String, required: [true, "Class name is required"], trim: true },
    section: { type: String, default: "All", trim: true },
    academicYear: { type: String, default: "2026-2027", trim: true },
    startDate: { type: String, required: [true, "Start date is required"] },
    endDate: { type: String, required: [true, "End date is required"] },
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

ExaminationSchema.index({ className: 1, startDate: -1 });

module.exports = mongoose.model("Examination", ExaminationSchema);
