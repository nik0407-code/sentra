const mongoose = require("mongoose");

const awarenessSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
    },

    category: {
      type: String,
      required: true,
      enum: [
        "Anti-Ragging",
        "Cyber Safety",
        "Mental Health",
        "Campus Safety",
        "General Awareness",
      ],
    },

    // Cloudinary video URL
    videoUrl: {
      type: String,
      required: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("Awareness", awarenessSchema);