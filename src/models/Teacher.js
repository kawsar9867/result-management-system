import mongoose from "mongoose";

const TeacherSchema = new mongoose.Schema(
  {
    teacherId: { type: String, required: true, unique: true, trim: true },
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, lowercase: true, trim: true },
    phone: { type: String, required: true, trim: true },
    qualification: { type: String, default: "" },
    specialization: { type: String, default: "" },
    subjects: { type: [String], default: [] },
    assignedClasses: { type: [String], default: [] },
    joinDate: { type: String, default: "" },
    experienceYears: { type: Number, default: 1 },
    salary: { type: Number, default: 0 },
    address: { type: String, default: "" },
    profileImage: { type: String, default: "" },
    status: { type: String, enum: ["Active", "On Leave", "Inactive"], default: "Active" },
    performanceScore: { type: Number, default: 90 },
  },
  { timestamps: true }
);

export default mongoose.models.Teacher || mongoose.model("Teacher", TeacherSchema);
