
const mongoose = require("mongoose");
const Notification = require("../models/Notification");

// Employee ownership filter.
// New notifications use assignedUser.
// Older task notifications can still use assignedTo.
const getNotificationAccessFilter = (user) => {
    if (user.role !== "employee") {
        return {};
    }

    return {
        $or: [
            { assignedUser: user._id },
            {
                assignedUser: null,
                assignedTo: user.name,
            },
        ],
    };
};

// POST /api/notifications
const createNotification = async (req, res) => {
    try {
        const {
            title,
            message,
            type,
            task,
            followUp,
            assignedUser,
            assignedTo,
        } = req.body;

        if (!title || !message || (!assignedUser && !assignedTo)) {
            return res.status(400).json({
                success: false,
                message: "Title, message and employee assignment are required.",
            });
        }

        if (
            assignedUser &&
            !mongoose.Types.ObjectId.isValid(assignedUser)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid assigned employee ID.",
            });
        }

        if (task && !mongoose.Types.ObjectId.isValid(task)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID.",
            });
        }

        if (followUp && !mongoose.Types.ObjectId.isValid(followUp)) {
            return res.status(400).json({
                success: false,
                message: "Invalid follow-up ID.",
            });
        }

        const notificationType = type || "system";

        const reminderKey =
            notificationType !== "system"
                ? task
                    ? `${task}:${notificationType}`
                    : followUp
                        ? `${followUp}:${notificationType}`
                        : undefined
                : undefined;

        const notification = await Notification.create({
            title,
            message,
            type: notificationType,
            task: task || null,
            followUp: followUp || null,
            assignedUser: assignedUser || null,
            assignedTo: assignedTo || "",
            reminderKey,
        });

        return res.status(201).json({
            success: true,
            duplicate: false,
            message: "Notification created successfully.",
            notification,
        });

    } catch (error) {
        if (
            error.code === 11000 &&
            error.keyPattern?.reminderKey
        ) {
            return res.status(200).json({
                success: true,
                duplicate: true,
                message: "This reminder notification already exists.",
            });
        }

        console.error("Create notification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to create notification.",
        });
    }
};

// GET /api/notifications
const getNotifications = async (req, res) => {
    try {
        const {
            isRead,
            page = 1,
            limit = 20,
        } = req.query;

        const accessFilter = getNotificationAccessFilter(req.user);
        const filter = { ...accessFilter };

        if (isRead === "true") {
            filter.isRead = true;
        } else if (isRead === "false") {
            filter.isRead = false;
        }

        const pageNumber = Math.max(1, Number(page) || 1);
        const limitNumber = Math.min(
            100,
            Math.max(1, Number(limit) || 20)
        );

        const [notifications, total, unreadCount] = await Promise.all([
            Notification.find(filter)
                .populate("task", "title dueDate status priority")
                .populate(
                    "followUp",
                    "followUpType scheduledAt status notes outcome"
                )
                .populate("assignedUser", "name email")
                .sort({ createdAt: -1 })
                .skip((pageNumber - 1) * limitNumber)
                .limit(limitNumber)
                .lean(),

            Notification.countDocuments(filter),

            Notification.countDocuments({
                $and: [
                    accessFilter,
                    { isRead: false },
                ],
            }),
        ]);

        return res.status(200).json({
            success: true,
            notifications,
            total,
            unreadCount,
            currentPage: pageNumber,
            totalPages: Math.ceil(total / limitNumber),
        });

    } catch (error) {
        console.error("Get notifications error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to fetch notifications.",
        });
    }
};

// PATCH /api/notifications/:id/read
const markAsRead = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID.",
            });
        }

        const notification = await Notification.findOneAndUpdate(
            {
                _id: id,
                ...getNotificationAccessFilter(req.user),
            },
            {
                isRead: true,
                readAt: new Date(),
            },
            { new: true }
        );

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification,
        });

    } catch (error) {
        console.error("Mark notification read error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update notification.",
        });
    }
};

// PATCH /api/notifications/read-all
const markAllAsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            {
                isRead: false,
                ...getNotificationAccessFilter(req.user),
            },
            {
                $set: {
                    isRead: true,
                    readAt: new Date(),
                },
            }
        );

        return res.status(200).json({
            success: true,
            message: "Notifications marked as read.",
        });

    } catch (error) {
        console.error("Mark all notifications read error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to update notifications.",
        });
    }
};

// DELETE /api/notifications/:id
const deleteNotification = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid notification ID.",
            });
        }

        const notification = await Notification.findOneAndDelete({
            _id: id,
            ...getNotificationAccessFilter(req.user),
        });

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found.",
            });
        }

        return res.status(200).json({
            success: true,
            message: "Notification deleted successfully.",
        });

    } catch (error) {
        console.error("Delete notification error:", error);

        return res.status(500).json({
            success: false,
            message: "Unable to delete notification.",
        });
    }
};

module.exports = {
    createNotification,
    getNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
};
