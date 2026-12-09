
const mongoose = require("mongoose");

const siteVisitSchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    purpose: {
      type: String,
      enum: [
        "Initial Inspection",
        "Site Measurement",
        "Client Meeting",
        "Progress Inspection",
        "Material Inspection",
        "Other",
      ],
      default: "Other",
    },

    visitDate: {
      type: Date,
      required: true,
      index: true,
    },

    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 300,
    },

    assignedTo: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    status: {
      type: String,
      enum: ["Scheduled", "Completed", "Cancelled"],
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

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "sitevisits",
  }
);

siteVisitSchema.index({ project: 1, visitDate: 1 });
siteVisitSchema.index({ assignedTo: 1, visitDate: 1 });

module.exports = mongoose.model("SiteVisit", siteVisitSchema);
