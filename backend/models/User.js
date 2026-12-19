const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Full name is required"], trim: true, maxlength: 120 },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    passwordHash: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["Super Admin", "Admin", "Teacher", "Student"],
      default: "Student",
    },
    phone: { type: String, default: "", trim: true },
    department: { type: String, default: "", trim: true },
    avatar: { type: String, default: "" },
    status: { type: String, enum: ["Active", "Inactive"], default: "Active" },
    themePreference: { type: String, enum: ["light", "dark", "system"], default: "light" },
    notificationPreferences: {
      emailAlerts: { type: Boolean, default: true },
      paymentAlerts: { type: Boolean, default: true },
      attendanceAlerts: { type: Boolean, default: true },
      examAlerts: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.passwordHash;
        delete ret.__v;
        ret._id = String(ret._id);
        return ret;
      },
    },
    toObject: {
      virtuals: true,
      transform: (_doc, ret) => {
        delete ret.passwordHash;
        delete ret.__v;
        ret._id = String(ret._id);
        return ret;
      },
    },
  }
);

UserSchema.index({ role: 1, status: 1 });

UserSchema.virtual("fullName")
  .get(function () {
    return this.name;
  })
  .set(function (val) {
    this.name = val;
  });

module.exports = mongoose.model("User", UserSchema);
