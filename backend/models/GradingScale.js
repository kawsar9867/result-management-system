const mongoose = require("mongoose");

const GradingRuleSchema = new mongoose.Schema(
  {
    minMarks: { type: Number, required: true, min: 0, max: 100 },
    maxMarks: { type: Number, required: true, min: 0, max: 100 },
    grade: { type: String, required: true, trim: true },
    gradePoint: { type: Number, required: true, min: 0 },
    isPass: { type: Boolean, default: true },
  },
  { _id: false }
);

const GradingScaleSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, "Grading scale name is required"], unique: true, trim: true },
    description: { type: String, default: "", trim: true },
    maxGpa: { type: Number, default: 5.0, min: 1 },
    isDefault: { type: Boolean, default: false },
    rules: {
      type: [GradingRuleSchema],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one grading rule is required.",
      },
    },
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

module.exports = mongoose.model("GradingScale", GradingScaleSchema);
