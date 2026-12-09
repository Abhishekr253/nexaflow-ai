
const express = require("express");
const router = express.Router();

const {
    getAnalytics,
} = require("../controllers/analyticsController");

const {
    protect,
    authorizeRoles,
} = require("../middleware/authMiddleware");

// Only authenticated admins can access company-wide analytics.
router.get("/", protect, authorizeRoles("admin"), getAnalytics);

module.exports = router;
