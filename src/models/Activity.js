import mongoose from "mongoose";

const ActivitySchema = new mongoose.Schema(
  {
    type: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, default: "" },
    actor: { type: String, default: "System" },
    timestamp: { type: String, required: true },
  },
  { timestamps: true }
);

export default mongoose.models.Activity || mongoose.model("Activity", ActivitySchema);
