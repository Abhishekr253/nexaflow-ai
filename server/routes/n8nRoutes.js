
const express = require("express");
const router = express.Router();

const {
  fetchWorkflows,
  fetchExecutions,
  fetchExecutionById,
  fetchReminderExecutions,
} = require("../controllers/n8nController");

router.get("/workflows", fetchWorkflows);
router.get("/executions", fetchExecutions);
router.get("/executions/:id", fetchExecutionById);
router.get("/reminder-executions", fetchReminderExecutions);

module.exports = router;
