
const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");

const {
    chatWithEmployeeAssistant,
} = require("../controllers/employeeWorkAssistantController");

router.use(protect);

router.post("/chat", chatWithEmployeeAssistant);

module.exports = router;
