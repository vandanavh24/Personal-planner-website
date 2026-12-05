const mongoose = require("mongoose");

const milestoneSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    completed: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true }
);

const goalSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Goal title is required"],
      trim: true,
      minlength: [1, "Goal title cannot be empty"],
      maxlength: [160, "Goal title cannot exceed 160 characters"],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    category: {
      type: String,
      default: "Personal",
      trim: true,
      maxlength: [50, "Category cannot exceed 50 characters"],
    },
    targetDate: {
      type: Date,
      default: null,
      index: true,
    },
    progress: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    status: {
      type: String,
      enum: ["Active", "Completed", "Paused"],
      default: "Active",
      index: true,
    },
    milestones: {
      type: [milestoneSchema],
      default: [],
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

goalSchema.index({ user: 1, status: 1, targetDate: 1 });

goalSchema.pre("save", function () {
  if (this.progress >= 100) {
    this.progress = 100;
    this.status = "Completed";
    if (!this.completedAt) {
      this.completedAt = new Date();
    }
  } else if (this.status === "Completed") {
    this.progress = 100;
    if (!this.completedAt) {
      this.completedAt = new Date();
    }
  } else {
    this.completedAt = null;
  }
});

module.exports = mongoose.model("Goal", goalSchema);
