
const express = require("express");
const router = express.Router();

const {
    getSystemHealth,
    getReminderStats,
} = require("../controllers/systemController");

router.get("/health", getSystemHealth);
router.get("/reminder-stats", getReminderStats);

module.exports = router;
