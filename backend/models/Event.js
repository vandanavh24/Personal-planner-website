const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Event title is required"],
      trim: true,
      minlength: [1, "Event title cannot be empty"],
      maxlength: [160, "Event title cannot exceed 160 characters"],
    },
    description: {
      type: String,
      default: "",
      trim: true,
      maxlength: [2000, "Description cannot exceed 2000 characters"],
    },
    startDate: {
      type: Date,
      required: [true, "Start date is required"],
      index: true,
    },
    endDate: {
      type: Date,
      required: [true, "End date is required"],
      validate: {
        validator: function (value) {
          return !this.startDate || value >= this.startDate;
        },
        message: "End date must be after or equal to start date",
      },
    },
    allDay: {
      type: Boolean,
      default: false,
    },
    category: {
      type: String,
      default: "Schedule",
      trim: true,
      maxlength: [50, "Category cannot exceed 50 characters"],
    },
    color: {
      type: String,
      default: "#4f46e5",
      trim: true,
    },
    location: {
      type: String,
      default: "",
      trim: true,
      maxlength: [160, "Location cannot exceed 160 characters"],
    },
  },
  { timestamps: true }
);

eventSchema.index({ user: 1, startDate: 1, endDate: 1 });

module.exports = mongoose.model("Event", eventSchema);
