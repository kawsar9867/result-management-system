const mongoose = require("mongoose");

const SettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    institutionName: { type: String, default: "EduFlow Academy & Institute", trim: true },
    tagline: { type: String, default: "", trim: true },
    email: { type: String, default: "", trim: true },
    phone: { type: String, default: "", trim: true },
    address: { type: String, default: "", trim: true },
    website: { type: String, default: "", trim: true },
    academicYear: { type: String, default: "2026-2027", trim: true },
    gradingScale: { type: String, default: "5.00 GPA Standard", trim: true },
    currency: { type: String, default: "USD", trim: true },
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

module.exports = mongoose.model("Setting", SettingSchema);
