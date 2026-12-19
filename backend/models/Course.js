const mongoose = require("mongoose");

const CourseSchema = new mongoose.Schema(
  {
    courseCode: { type: String, required: true, unique: true, uppercase: true, trim: true },
    title: { type: String, required: [true, "Course title is required"], trim: true },
    description: { type: String, default: "", trim: true },
    credits: { type: Number, default: 3, min: 1 },
    department: { type: String, default: "General", trim: true },
    className: { type: String, required: [true, "Class name is required"], trim: true },
    teacherId: { type: String, default: "", trim: true },
    teacherName: { type: String, default: "", trim: true },
    subjects: { type: [String], default: [] },
    enrolledCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ["Active", "Archived"], default: "Active" },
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

CourseSchema.index({ className: 1, department: 1, status: 1 });

module.exports = mongoose.model("Course", CourseSchema);
