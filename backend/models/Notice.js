const mongoose = require("mongoose");

const NoticeSchema = new mongoose.Schema(
  {
    title: { type: String, required: [true, "Notice title is required"], trim: true },
    content: { type: String, required: [true, "Notice content is required"], trim: true },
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
    authorId: { type: String, default: "" },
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

NoticeSchema.index({ isPinned: -1, publishDate: -1 });

module.exports = mongoose.model("Notice", NoticeSchema);
