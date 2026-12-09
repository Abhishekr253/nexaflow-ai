
const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema(
  {
    // Each lead can be converted into only one project.
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      required: true,
      unique: true,
      index: true,
    },

    projectName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },

    projectType: {
      type: String,
      enum: [
        "Construction",
        "Interior Design",
        "Renovation",
        "Commercial Fit-out",
        "Other",
      ],
      default: "Other",
    },

    status: {
      type: String,
      enum: [
        "Planning",
        "In Progress",
        "On Hold",
        "Completed",
        "Cancelled",
      ],
      default: "Planning",
      index: true,
    },

    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    // Project manager responsible for the project.
    projectManager: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },

    // Other employees working on this project.
    teamMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],

    estimatedBudget: {
      type: Number,
      min: 0,
      default: 0,
    },

    startDate: {
      type: Date,
      default: null,
    },

    expectedEndDate: {
      type: Date,
      default: null,
    },

    actualEndDate: {
      type: Date,
      default: null,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },
  },
  {
    timestamps: true,
    collection: "projects",
  }
);

// Useful filtering and sorting indexes.
projectSchema.index({ status: 1, createdAt: -1 });
projectSchema.index({ projectManager: 1, status: 1 });
projectSchema.index({ teamMembers: 1 });

module.exports = mongoose.model("Project", projectSchema);
