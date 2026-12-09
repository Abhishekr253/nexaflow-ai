
const express = require("express");
const router = express.Router();

const {
    getPendingReminders,
    markReminderAsSent,
    getPendingFollowUpReminders,
    markFollowUpReminderAsSent,
} = require("../controllers/reminderController");

const { requireN8nSecret } = require("../middleware/n8nAuthMiddleware");

router.use(requireN8nSecret);

// Existing task reminder endpoints
router.get("/pending", getPendingReminders);
router.patch("/:id/sent", markReminderAsSent);

// New follow-up reminder endpoints
router.get("/follow-ups/pending", getPendingFollowUpReminders);
router.patch(
    "/follow-ups/:id/sent",
    markFollowUpReminderAsSent
);

module.exports = router;
