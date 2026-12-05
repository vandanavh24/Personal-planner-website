const mongoose = require("mongoose");

const habitCompletionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    habit: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Habit",
      required: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: [true, "Date key (YYYY-MM-DD) is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "dateKey must follow YYYY-MM-DD format"],
      index: true,
    },
    completedAt: {
      type: Date,
      default: Date.now,
    },
    notes: {
      type: String,
      default: "",
      trim: true,
      maxlength: 250,
    },
  },
  { timestamps: true }
);

// Prevent duplicate completion records for the same habit and date
habitCompletionSchema.index({ user: 1, habit: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model("HabitCompletion", habitCompletionSchema);
