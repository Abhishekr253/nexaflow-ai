
const express = require("express");
const router = express.Router();

const {
    getNotifications,
    createNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
} = require("../controllers/notificationController");

const { protect } = require("../middleware/authMiddleware");
const { requireN8nSecret } = require("../middleware/n8nAuthMiddleware");

// n8n uses its dedicated secret to create notifications.
router.post("/", requireN8nSecret, createNotification);

// Dashboard notification actions require a logged-in user.
router.use(protect);

router.get("/", getNotifications);
router.patch("/read-all", markAllAsRead);
router.patch("/:id/read", markAsRead);
router.delete("/:id", deleteNotification);

module.exports = router;
