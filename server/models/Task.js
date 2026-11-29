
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

        lead: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Lead",
            required: true,
            index: true,
        },

        assignedTo: {
            type: String,
            trim: true,
            default: "",
        },

        dueDate: {
            type: Date,
            required: true,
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
    },
    {
        timestamps: true,
        collection: "tasks",
    }
);

// Improve task filtering and sorting performance.
taskSchema.index({ dueDate: 1, status: 1 });
taskSchema.index({ lead: 1, dueDate: 1 });
taskSchema.index({ assignedTo: 1, status: 1 });

module.exports = mongoose.model("Task", taskSchema);
