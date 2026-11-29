
const mongoose = require("mongoose");
const Notification = require("../models/Notification");



// POST /api/notifications
const createNotification = async (req, res) => {
    try {
        const {
            title,
            message,
            type,
            task,
            assignedTo,
        } = req.body;

        if (!title || !message) {
            return res.status(400).json({
                success: false,
                message: "Title and message are required.",
            });
        }

        // Generate a unique key for each task reminder type
        const reminderKey =
            task && type && type !== "system"
                ? `${task}:${type}`
                : undefined;

        const notification = await Notification.create({
            title,
            message,
            type: type || "system",
            task: task || null,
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
        // Prevent duplicate reminder notifications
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

        const filter = {};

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
                .sort({ createdAt: -1 })
                .skip((pageNumber - 1) * limitNumber)
                .limit(limitNumber)
                .lean(),

            Notification.countDocuments(filter),

            Notification.countDocuments({ isRead: false }),
        ]);

        res.status(200).json({
            success: true,
            notifications,
            total,
            unreadCount,
            currentPage: pageNumber,
            totalPages: Math.ceil(total / limitNumber),
        });
    } catch (error) {
        console.error("Get notifications error:", error);

        res.status(500).json({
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

        const notification = await Notification.findByIdAndUpdate(
            id,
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

        res.status(200).json({
            success: true,
            message: "Notification marked as read.",
            notification,
        });
    } catch (error) {
        console.error("Mark notification read error:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update notification.",
        });
    }
};

// PATCH /api/notifications/read-all
const markAllAsRead = async (req, res) => {
    try {
        await Notification.updateMany(
            { isRead: false },
            {
                $set: {
                    isRead: true,
                    readAt: new Date(),
                },
            }
        );

        res.status(200).json({
            success: true,
            message: "All notifications marked as read.",
        });
    } catch (error) {
        console.error("Mark all notifications read error:", error);

        res.status(500).json({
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

        const notification = await Notification.findByIdAndDelete(id);

        if (!notification) {
            return res.status(404).json({
                success: false,
                message: "Notification not found.",
            });
        }

        res.status(200).json({
            success: true,
            message: "Notification deleted successfully.",
        });
    } catch (error) {
        console.error("Delete notification error:", error);

        res.status(500).json({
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
