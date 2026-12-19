import mongoose from "mongoose";

const NoticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    content: { type: String, required: true },
    category: {
      type: String,
      enum: ["Academic", "Examination", "Event", "Fee", "Urgent", "General"],
      default: "General",
    },
    priority: { type: String, enum: ["High", "Normal", "Low"], default: "Normal" },
    isPinned: { type: Boolean, default: false },
    publishDate: { type: String, required: true },
    expiryDate: { type: String, default: "" },
    audience: {
      type: String,
      enum: ["All", "Students", "Teachers", "Staff"],
      default: "All",
    },
    authorName: { type: String, default: "Admin" },
  },
  { timestamps: true }
);

export default mongoose.models.Notice || mongoose.model("Notice", NoticeSchema);
