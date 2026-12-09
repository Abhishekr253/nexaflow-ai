
const mongoose = require("mongoose");
const Task = require("../models/Task");
const FollowUp = require("../models/FollowUp");

// GET /api/reminders/pending
// Existing task reminder functionality
const getPendingReminders = async (req, res) => {
    try {
        const now = new Date();
        const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);

        const tasks = await Task.find({
            status: { $in: ["Pending", "In Progress"] },
            $or: [
                {
                    dueDate: { $gt: in1Hour, $lte: in24Hours },
                    "reminderHistory.upcoming24hSentAt": null,
                },
                {
                    dueDate: { $gt: now, $lte: in1Hour },
                    "reminderHistory.due1hSentAt": null,
                },
                {
                    dueDate: { $lte: now },
                    "reminderHistory.overdueSentAt": null,
                },
            ],
        })
            .populate("lead", "customerName email")
            .sort({ dueDate: 1 })
            .lean();

        const reminders = tasks.map((task) => {
            const dueDate = new Date(task.dueDate);

            let reminderType;

            if (dueDate <= now) {
                reminderType = "overdue";
            } else if (dueDate <= in1Hour) {
                reminderType = "due1h";
            } else {
                reminderType = "upcoming24h";
            }

            return { ...task, reminderType };
        });

        return res.status(200).json({
            success: true,
            count: reminders.length,
            reminders,
        });

    } catch (error) {
        console.error("Get pending task reminders error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch pending task reminders.",
        });
    }
};

// PATCH /api/reminders/:id/sent
// Existing task reminder tracking
const markReminderAsSent = async (req, res) => {
    try {
        const { id } = req.params;
        const { reminderType } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID.",
            });
        }

        const reminderFields = {
            upcoming24h: "reminderHistory.upcoming24hSentAt",
            due1h: "reminderHistory.due1hSentAt",
            overdue: "reminderHistory.overdueSentAt",
        };

        const field = reminderFields[reminderType];

        if (!field) {
            return res.status(400).json({
                success: false,
                message: "Invalid reminder type.",
            });
        }

        const task = await Task.findOneAndUpdate(
            {
                _id: id,
                [field]: null,
            },
            {
                $set: { [field]: new Date() },
            },
            { new: true }
        );

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found or reminder already sent.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Task reminder marked as sent.",
        });

    } catch (error) {
        console.error("Mark task reminder sent error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update task reminder history.",
        });
    }
};

// GET /api/reminders/follow-ups/pending
// Fetch follow-ups requiring reminders
const getPendingFollowUpReminders = async (req, res) => {
    try {
        const now = new Date();
        const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);
        const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);

        const followUps = await FollowUp.find({
            status: "Scheduled",
            scheduledAt: { $exists: true },
            $or: [
                {
                    scheduledAt: { $gt: in1Hour, $lte: in24Hours },
                    "reminderHistory.upcoming24hSentAt": null,
                },
                {
                    scheduledAt: { $gt: now, $lte: in1Hour },
                    "reminderHistory.due1hSentAt": null,
                },
                {
                    scheduledAt: { $lte: now },
                    "reminderHistory.overdueSentAt": null,
                },
            ],
        })
            .populate("lead", "customerName email phone projectType")
            .populate("assignedUser", "name email")
            .sort({ scheduledAt: 1 })
            .lean();

        const reminders = followUps.map((followUp) => {
            const scheduledAt = new Date(followUp.scheduledAt);

            let reminderType;

            if (scheduledAt <= now) {
                reminderType = "overdue";
            } else if (scheduledAt <= in1Hour) {
                reminderType = "due1h";
            } else {
                reminderType = "upcoming24h";
            }

            return {
                ...followUp,
                reminderType,
                assignedEmployee: followUp.assignedUser
                    ? {
                        _id: followUp.assignedUser._id,
                        name: followUp.assignedUser.name,
                        email: followUp.assignedUser.email,
                    }
                    : null,
            };
        });

        return res.status(200).json({
            success: true,
            count: reminders.length,
            reminders,
        });

    } catch (error) {
        console.error("Get pending follow-up reminders error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch pending follow-up reminders.",
        });
    }
};

// PATCH /api/reminders/follow-ups/:id/sent
// Record follow-up reminder history
const markFollowUpReminderAsSent = async (req, res) => {
    try {
        const { id } = req.params;
        const { reminderType } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid follow-up ID.",
            });
        }

        const reminderFields = {
            upcoming24h: "reminderHistory.upcoming24hSentAt",
            due1h: "reminderHistory.due1hSentAt",
            overdue: "reminderHistory.overdueSentAt",
        };

        const field = reminderFields[reminderType];

        if (!field) {
            return res.status(400).json({
                success: false,
                message: "Invalid reminder type.",
            });
        }

        const followUp = await FollowUp.findOneAndUpdate(
            {
                _id: id,
                status: "Scheduled",
                [field]: null,
            },
            {
                $set: { [field]: new Date() },
            },
            { new: true }
        );

        if (!followUp) {
            return res.status(404).json({
                success: false,
                message: "Follow-up not found, no longer scheduled, or reminder already sent.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Follow-up reminder marked as sent.",
        });

    } catch (error) {
        console.error("Mark follow-up reminder sent error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update follow-up reminder history.",
        });
    }
};

module.exports = {
    getPendingReminders,
    markReminderAsSent,
    getPendingFollowUpReminders,
    markFollowUpReminderAsSent,
};
