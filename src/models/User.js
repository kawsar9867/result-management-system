import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ["Super Admin", "Admin", "Teacher", "Student"],
      default: "Student",
    },
    phone: { type: String, default: "" },
    department: { type: String, default: "" },
    avatar: { type: String, default: "" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    themePreference: { type: String, default: "light" },
    notificationPreferences: {
      emailAlerts: { type: Boolean, default: true },
      paymentAlerts: { type: Boolean, default: true },
      attendanceAlerts: { type: Boolean, default: true },
      examAlerts: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);
