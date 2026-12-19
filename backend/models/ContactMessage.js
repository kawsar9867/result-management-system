const mongoose = require("mongoose");

const ContactMessageSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Name is required"], trim: true, maxlength: 120 },
    email: {
      type: String,
      required: [true, "Email is required"],
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, "Please provide a valid email address"],
    },
    subject: { type: String, required: [true, "Subject is required"], trim: true, maxlength: 160 },
    message: { type: String, required: [true, "Message is required"], trim: true, maxlength: 3000 },
    status: { type: String, enum: ["New", "Read", "Resolved"], default: "New" },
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

ContactMessageSchema.index({ createdAt: -1 });

module.exports = mongoose.model("ContactMessage", ContactMessageSchema);
