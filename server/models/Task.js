
const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    description: {
      type: String,
      trim: true,
      default: "",
    },

    // Existing lead association
    lead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Lead",
      default: null,
      index: true,
    },

    // New project association
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Project",
      default: null,
      index: true,
    },

    taskType: {
      type: String,
      enum: ["General Task", "Project Milestone"],
      default: "General Task",
    },

    milestoneCategory: {
      type: String,
      enum: [
        "",
        "Planning",
        "Design",
        "Site Preparation",
        "Foundation",
        "Structural Work",
        "Electrical",
        "Plumbing",
        "Masonry",
        "Flooring",
        "Painting",
        "Interior Work",
        "Material Procurement",
        "Inspection",
        "Handover",
        "Other",
      ],
      default: "",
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

    dueDate: {
      type: Date,
      required: true,
    },

    startDate: {
      type: Date,
      default: null,
    },

    completedAt: {
      type: Date,
      default: null,
    },

    actualStartDate: {
      type: Date,
      default: null,
    },

    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
    },

    status: {
      type: String,
      enum: ["Pending", "In Progress", "Completed", "Cancelled"],
      default: "Pending",
    },

    progress: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },

    dependencies: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Task",
      },
    ],

    notes: {
      type: String,
      trim: true,
      default: "",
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
  },
  {
    timestamps: true,
    collection: "tasks",
  }
);

// Filtering and sorting indexes
taskSchema.index({ dueDate: 1, status: 1 });
taskSchema.index({ lead: 1, dueDate: 1 });
taskSchema.index({ project: 1, dueDate: 1 });
taskSchema.index({ assignedTo: 1, status: 1 });
taskSchema.index({ assignedUser: 1, status: 1 });

module.exports = mongoose.model("Task", taskSchema);
