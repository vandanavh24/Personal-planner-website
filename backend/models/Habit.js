const mongoose = require("mongoose");

const habitSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, "Habit name is required"],
      trim: true,
      minlength: [1, "Habit name cannot be empty"],
      maxlength: [120, "Habit name cannot exceed 120 characters"],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [500, "Description cannot exceed 500 characters"],
    },
    frequency: {
      type: String,
      enum: ["daily", "weekly"],
      default: "daily",
    },
    targetDaysPerWeek: {
      type: Number,
      default: 7,
      min: 1,
      max: 7,
    },
    category: {
      type: String,
      default: "Wellness",
      trim: true,
      maxlength: [50, "Category cannot exceed 50 characters"],
    },
    color: {
      type: String,
      default: "#10b981",
      trim: true,
    },
    archived: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

habitSchema.index({ user: 1, archived: 1, createdAt: -1 });

module.exports = mongoose.model("Habit", habitSchema);
