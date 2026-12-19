const mongoose = require("mongoose");

const ClassSectionSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Class name is required"], unique: true, trim: true },
    gradeLevel: { type: Number, default: 9, min: 1 },
    sections: { type: [String], default: ["A", "B"] },
    classTeacherId: { type: String, default: "", trim: true },
    classTeacherName: { type: String, default: "", trim: true },
    roomNumber: { type: String, default: "", trim: true },
    capacity: { type: Number, default: 50, min: 1 },
    academicYear: { type: String, default: "2026-2027", trim: true },
    subjects: { type: [String], default: [] },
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

module.exports = mongoose.model("ClassSection", ClassSectionSchema);
