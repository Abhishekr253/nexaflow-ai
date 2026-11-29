
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: true,
            trim: true,
        },

        message: {
            type: String,
            required: true,
            trim: true,
        },

        type: {
            type: String,
            enum: [
                "task_upcoming",
                "task_due",
                "task_overdue",
                "system",
            ],
            default: "system",
        },

        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            default: null,
        },

        // Prevent duplicate task reminder notifications
        reminderKey: {
            type: String,
            trim: true,
            default: undefined,
        },

        assignedTo: {
            type: String,
            trim: true,
            default: "",
        },

        isRead: {
            type: Boolean,
            default: false,
        },

        readAt: {
            type: Date,
            default: null,
        },
    },
    {
        timestamps: true,
        collection: "notifications",
    }
);

notificationSchema.index({ isRead: 1, createdAt: -1 });
notificationSchema.index({ assignedTo: 1, createdAt: -1 });

// Each reminder key can exist only once
notificationSchema.index(
    { reminderKey: 1 },
    { unique: true, sparse: true }
);

module.exports = mongoose.model(
    "Notification",
    notificationSchema
);
