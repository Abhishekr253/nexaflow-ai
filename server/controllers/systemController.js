
const mongoose = require("mongoose");
const Task = require("../models/Task");

const getSystemHealth = async (req, res) => {
  const mongoConnected = mongoose.connection.readyState === 1;

  let n8nStatus = "offline";

  try {
    const n8nUrl = process.env.N8N_BASE_URL || "http://localhost:5678";

    const response = await fetch(`${n8nUrl}/healthz`, {
      signal: AbortSignal.timeout(5000),
    });

    if (response.ok) {
      n8nStatus = "online";
    }
  } catch (error) {
    console.error("n8n health check failed:", error.message);
  }

  res.status(200).json({
    success: true,
    timestamp: new Date().toISOString(),
    services: {
      backend: "online",
      mongodb: mongoConnected ? "connected" : "disconnected",
      n8n: n8nStatus,
    },
  });
};

// GET /api/system/reminder-stats
const getReminderStats = async (req, res) => {
  try {
    const now = new Date();
    const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);
    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const activeTasks = {
      status: { $in: ["Pending", "In Progress"] },
    };

    const [upcoming, dueInOneHour, overdue] = await Promise.all([
      Task.countDocuments({
        ...activeTasks,
        dueDate: { $gt: in1Hour, $lte: in24Hours },
        "reminderHistory.upcoming24hSentAt": null,
      }),

      Task.countDocuments({
        ...activeTasks,
        dueDate: { $gt: now, $lte: in1Hour },
        "reminderHistory.due1hSentAt": null,
      }),

      Task.countDocuments({
        ...activeTasks,
        dueDate: { $lte: now },
        "reminderHistory.overdueSentAt": null,
      }),
    ]);

    return res.status(200).json({
      success: true,
      timestamp: now.toISOString(),
      stats: {
        upcoming,
        dueInOneHour,
        overdue,
        totalPending: upcoming + dueInOneHour + overdue,
      },
    });
  } catch (error) {
    console.error("Reminder stats error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch reminder statistics.",
    });
  }
};

module.exports = {
  getSystemHealth,
  getReminderStats,
};
