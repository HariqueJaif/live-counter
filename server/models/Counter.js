const mongoose = require("mongoose");

const counterSchema = new mongoose.Schema(
  {
    visitorId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    count: {
      type: Number,
      default: 0,
      min: 0,
    },

    clickHistory: [
      {
        clickedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  {
    timestamps: true,
  }
);

const Counter = mongoose.model("Counter", counterSchema);

module.exports = Counter;