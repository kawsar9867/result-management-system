import mongoose from "mongoose";

const CourseSchema = new mongoose.Schema(
  {
    courseCode: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    credits: { type: Number, default: 3 },
    department: { type: String, default: "" },
    className: { type: String, required: true },
    teacherId: { type: String, default: "" },
    teacherName: { type: String, default: "" },
    subjects: { type: [String], default: [] },
    enrolledCount: { type: Number, default: 0 },
    status: { type: String, enum: ["Active", "Archived"], default: "Active" },
  },
  { timestamps: true }
);

export default mongoose.models.Course || mongoose.model("Course", CourseSchema);
