const Task = require("../models/Task");

// GET /api/reminders/pending
const getPendingReminders = async (req, res) => {
  try {
    const now = new Date();

    const in24Hours = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const in1Hour = new Date(now.getTime() + 60 * 60 * 1000);

    const tasks = await Task.find({
      status: { $in: ["Pending", "In Progress"] },
      $or: [
        {
          dueDate: { $gt: in1Hour, $lte: in24Hours },
          "reminderHistory.upcoming24hSentAt": null,
        },
        {
          dueDate: { $gt: now, $lte: in1Hour },
          "reminderHistory.due1hSentAt": null,
        },
        {
          dueDate: { $lte: now },
          "reminderHistory.overdueSentAt": null,
        },
      ],
    })
      .populate("lead", "customerName email")
      .sort({ dueDate: 1 })
      .lean();

    const reminders = tasks.map((task) => {
      const dueDate = new Date(task.dueDate);

      let reminderType = "";

      if (dueDate <= now) {
        reminderType = "overdue";
      } else if (dueDate <= in1Hour) {
        reminderType = "due1h";
      } else {
        reminderType = "upcoming24h";
      }

      return {
        ...task,
        reminderType,
      };
    });

    res.status(200).json({
      success: true,
      count: reminders.length,
      reminders,
    });
  } catch (error) {
    console.error("Get pending reminders error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch pending reminders.",
    });
  }
};

// PATCH /api/reminders/:id/sent
const markReminderAsSent = async (req, res) => {
  try {
    const { id } = req.params;
    const { reminderType } = req.body;

    const reminderFields = {
      upcoming24h: "reminderHistory.upcoming24hSentAt",
      due1h: "reminderHistory.due1hSentAt",
      overdue: "reminderHistory.overdueSentAt",
    };

    const field = reminderFields[reminderType];

    if (!field) {
      return res.status(400).json({
        success: false,
        message: "Invalid reminder type.",
      });
    }

    const task = await Task.findOneAndUpdate(
      {
        _id: id,
        [field]: null,
      },
      {
        $set: {
          [field]: new Date(),
        },
      },
      { new: true },
    );

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found or reminder already sent.",
      });
    }

    res.status(200).json({
      success: true,
      message: "Reminder marked as sent.",
    });
  } catch (error) {
    console.error("Mark reminder sent error:", error);

    res.status(500).json({
      success: false,
      message: "Unable to update reminder history.",
    });
  }
};

module.exports = {
  getPendingReminders,
  markReminderAsSent,
};
