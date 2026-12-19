import mongoose from "mongoose";

const AttendanceSchema = new mongoose.Schema(
  {
    date: { type: String, required: true },
    className: { type: String, required: true },
    section: { type: String, default: "A" },
    markedBy: { type: String, default: "Admin" },
    records: [
      {
        studentId: String,
        studentCode: String,
        studentName: String,
        rollNumber: String,
        status: {
          type: String,
          enum: ["Present", "Absent", "Late", "Leave"],
          default: "Present",
        },
        remarks: { type: String, default: "" },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.models.Attendance || mongoose.model("Attendance", AttendanceSchema);
