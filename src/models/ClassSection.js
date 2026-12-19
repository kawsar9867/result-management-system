import mongoose from "mongoose";

const ClassSectionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    gradeLevel: { type: Number, default: 9 },
    sections: { type: [String], default: ["A", "B"] },
    classTeacherId: { type: String, default: "" },
    classTeacherName: { type: String, default: "" },
    roomNumber: { type: String, default: "" },
    capacity: { type: Number, default: 50 },
    academicYear: { type: String, default: "2026-2027" },
    subjects: { type: [String], default: [] },
  },
  { timestamps: true }
);

export default mongoose.models.ClassSection ||
  mongoose.model("ClassSection", ClassSectionSchema);
