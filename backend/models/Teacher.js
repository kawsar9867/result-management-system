const mongoose = require("mongoose");

const TeacherSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    teacherId: { type: String, required: true, unique: true, trim: true },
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
    qualification: { type: String, default: "", trim: true },
    specialization: { type: String, default: "", trim: true },
    subjects: { type: [String], default: [] },
    assignedClasses: { type: [String], default: [] },
    assignedCourses: { type: [String], default: [] },
    joinDate: { type: String, default: "" },
    experienceYears: { type: Number, default: 1, min: 0 },
    salary: { type: Number, default: 0, min: 0 },
    address: { type: String, default: "", trim: true },
    profileImage: { type: String, default: "" },
    status: { type: String, enum: ["Active", "On Leave", "Inactive"], default: "Active" },
    performanceScore: { type: Number, default: 90, min: 0, max: 100 },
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

TeacherSchema.index({ status: 1 });

module.exports = mongoose.model("Teacher", TeacherSchema);
