
const express = require("express");
const router = express.Router();

const {
    getPendingReminders,
    markReminderAsSent,
} = require("../controllers/reminderController");

router.get("/pending", getPendingReminders);
router.patch("/:id/sent", markReminderAsSent);

module.exports = router;
