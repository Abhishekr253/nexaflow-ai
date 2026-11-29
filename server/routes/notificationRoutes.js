
const express = require("express");

const router = express.Router();

const {
    getNotifications,
    createNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
} = require("../controllers/notificationController");

// Get notifications and unread count
router.get("/", getNotifications);

router.post("/", createNotification);

// Mark all notifications as read
router.patch("/read-all", markAllAsRead);

// Mark one notification as read
router.patch("/:id/read", markAsRead);

// Delete notification
router.delete("/:id", deleteNotification);

module.exports = router;
