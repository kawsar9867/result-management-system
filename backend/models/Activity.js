const mongoose = require("mongoose");

const ActivitySchema = new mongoose.Schema(
  {
    type: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    actor: { type: String, default: "System", trim: true },
    timestamp: { type: String, required: true },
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

ActivitySchema.index({ timestamp: -1 });

module.exports = mongoose.model("Activity", ActivitySchema);
