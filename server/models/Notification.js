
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
                "follow_up_upcoming",
                "follow_up_due",
                "follow_up_overdue",
                "system",
            ],
            default: "system",
        },

        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            default: null,
        },

        followUp: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "FollowUp",
            default: null,
        },

        // Primary employee ownership reference
        assignedUser: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null,
            index: true,
        },

        // Legacy compatibility with existing notifications
        assignedTo: {
            type: String,
            trim: true,
            default: "",
        },

        reminderKey: {
            type: String,
            trim: true,
            default: undefined,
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
notificationSchema.index({ assignedUser: 1, createdAt: -1 });

notificationSchema.index(
    { reminderKey: 1 },
    { unique: true, sparse: true }
);

module.exports = mongoose.model(
    "Notification",
    notificationSchema
);
