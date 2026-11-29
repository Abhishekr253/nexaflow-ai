
const {
  getWorkflows,
  getExecutions,
  getExecutionById,
  getReminderExecutions,
} = require("../services/n8nService");

// Get all workflows
const fetchWorkflows = async (req, res) => {
  try {
    const data = await getWorkflows();

    res.status(200).json({
      success: true,
      workflows: data.data || [],
    });
  } catch (error) {
    console.error("Workflow fetch error:", error.message);

    res.status(502).json({
      success: false,
      message: "Unable to retrieve n8n workflows",
    });
  }
};


// Get executions with cursor-based pagination
const fetchExecutions = async (req, res) => {
  try {
    const requestedLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isFinite(requestedLimit)
      ? Math.min(Math.max(requestedLimit, 1), 100)
      : 20;

    const cursor =
      typeof req.query.cursor === "string" && req.query.cursor.trim()
        ? req.query.cursor.trim()
        : null;

    const data = await getExecutions(limit, cursor);

    res.status(200).json({
      success: true,
      executions: data.data || [],
      nextCursor: data.nextCursor || null,
      hasMore: Boolean(data.nextCursor),
    });
  } catch (error) {
    console.error("Execution fetch error:", error.message);

    res.status(502).json({
      success: false,
      message: "Unable to retrieve n8n executions",
    });
  }
};


// Get one execution by ID
const fetchExecutionById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid execution ID",
      });
    }

    const execution = await getExecutionById(id);

    res.status(200).json({
      success: true,
      execution,
    });
  } catch (error) {
    console.error("Execution details error:", error.message);

    res.status(502).json({
      success: false,
      message: "Unable to retrieve execution details",
    });
  }
};


// Get task reminder workflow execution history
const fetchReminderExecutions = async (req, res) => {
  try {
    const executions = await getReminderExecutions();

    res.status(200).json({
      success: true,
      count: executions.length,
      executions,
    });
  } catch (error) {
    console.error("Reminder execution fetch error:", error.message);

    res.status(502).json({
      success: false,
      message: "Unable to retrieve reminder execution history.",
    });
  }
};


module.exports = {
  fetchWorkflows,
  fetchExecutions,
  fetchExecutionById,
  fetchReminderExecutions
};
