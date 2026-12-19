const mongoose = require("mongoose");

const AttendanceSchema = new mongoose.Schema(
  {
    date: { type: String, required: [true, "Date is required"], trim: true },
    className: { type: String, required: [true, "Class name is required"], trim: true },
    section: { type: String, default: "A", trim: true },
    markedBy: { type: String, default: "Admin", trim: true },
    markedById: { type: String, default: "" },
    records: [
      {
        studentId: { type: String, required: true },
        studentCode: { type: String, default: "" },
        studentName: { type: String, default: "" },
        rollNumber: { type: String, default: "" },
        status: {
          type: String,
          enum: ["Present", "Absent", "Late", "Leave"],
          default: "Present",
        },
        remarks: { type: String, default: "" },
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

AttendanceSchema.index({ date: 1, className: 1, section: 1 }, { unique: true });
AttendanceSchema.index({ "records.studentId": 1 });

module.exports = mongoose.model("Attendance", AttendanceSchema);
