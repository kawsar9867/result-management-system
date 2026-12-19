import mongoose from "mongoose";

const SettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    institutionName: { type: String, default: "EduFlow Academy & Institute" },
    tagline: { type: String, default: "" },
    email: { type: String, default: "" },
    phone: { type: String, default: "" },
    address: { type: String, default: "" },
    website: { type: String, default: "" },
    academicYear: { type: String, default: "2026-2027" },
    gradingScale: { type: String, default: "4.0 GPA Standard" },
    currency: { type: String, default: "USD" },
  },
  { timestamps: true }
);

export default mongoose.models.Setting || mongoose.model("Setting", SettingSchema);
