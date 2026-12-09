
const mongoose = require("mongoose");

const followUpSchema = new mongoose.Schema(
  {
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      required: true,
      index: true,
    },

    followUpType: {
      type: String,
      enum: ["Call", "WhatsApp", "Email", "Meeting", "Site Visit", "Other"],
      required: true,
      default: "Call",
    },

    scheduledAt: {
      type: Date,
      required: true,
      index: true,
    },

    assignedTo: {
      type: String,
      trim: true,
      default: "",
    },

    assignedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    status: {
      type: String,
      enum: [
        "Scheduled",
        "Completed",
        "Missed",
        "Rescheduled",
        "Cancelled",
      ],
      default: "Scheduled",
      index: true,
    },

    notes: {
      type: String,
      trim: true,
      default: "",
    },

    outcome: {
      type: String,
      trim: true,
      default: "",
    },

    completedAt: {
      type: Date,
      default: null,
    },

    reminderHistory: {
      upcoming24hSentAt: {
        type: Date,
        default: null,
      },
      due1hSentAt: {
        type: Date,
        default: null,
      },
      overdueSentAt: {
        type: Date,
        default: null,
      },
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "followups",
  }
);

followUpSchema.index({ scheduledAt: 1, status: 1 });
followUpSchema.index({ lead: 1, scheduledAt: -1 });
followUpSchema.index({ assignedUser: 1, scheduledAt: 1 });

module.exports = mongoose.model("FollowUp", followUpSchema);
