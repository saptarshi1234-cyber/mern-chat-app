const mongoose = require("mongoose");

const messageSchema = mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Original message
    content: {
      type: String,
      trim: true,
      required: true,
    },

    // AI-translated version (per user delivery uses this)
    translatedContent: {
      type: String,
      default: null,
    },

    // Language code used for translation
    translatedLanguage: {
      type: String,
      default: null,
    },

    // Translation pipeline status
    translationStatus: {
      type: String,
      enum: ["pending", "translated", "failed", "skipped"],
      default: "pending",
      index: true,
    },

    chat: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Chat",
      required: true,
    },

    readBy: [
      { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    ],

    // Scheduling fields
    scheduled: { type: Boolean, default: false, index: true },
    scheduledFor: { type: Date, default: null, index: true },
    sent: { type: Boolean, default: false, index: true },

    deliveryType: {
      type: String,
      enum: ["instant", "scheduled"],
      default: "instant",
    },

    deliveredAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

// Efficient scheduler query index
messageSchema.index({ scheduled: 1, sent: 1, scheduledFor: 1 });

module.exports = mongoose.model("Message", messageSchema);
