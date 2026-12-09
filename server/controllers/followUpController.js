
const mongoose = require("mongoose");
const FollowUp = require("../models/FollowUp");
const Lead = require("../models/Lead");
const User = require("../models/User");

const FOLLOW_UP_TYPES = [
  "Call",
  "WhatsApp",
  "Email",
  "Meeting",
  "Site Visit",
  "Other",
];

const FOLLOW_UP_STATUSES = [
  "Scheduled",
  "Completed",
  "Missed",
  "Rescheduled",
  "Cancelled",
];

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const populateFollowUp = (query) =>
  query
    .populate("lead", "customerName email phone status projectType")
    .populate("assignedUser", "name email")
    .populate("createdBy", "name email");

const getEmployee = async (employeeId) => {
  if (!employeeId || employeeId === "") return null;

  if (!isValidId(employeeId)) {
    throw new Error("Invalid employee ID");
  }

  const employee = await User.findOne({
    _id: employeeId,
    role: "employee",
    isActive: true,
  });

  if (!employee) {
    throw new Error("Active employee not found");
  }

  return employee;
};

// GET /api/follow-ups
const getAllFollowUps = async (req, res) => {
  try {
    const {
      status,
      lead,
      assignedUser,
      followUpType,
      search,
      from,
      to,
      overdue,
    } = req.query;

    const filter = {};

    if (req.user.role === "employee") {
      filter.assignedUser = req.user._id;
    } else if (assignedUser) {
      if (!isValidId(assignedUser)) {
        return res.status(400).json({
          success: false,
          message: "Invalid employee ID",
        });
      }

      filter.assignedUser = assignedUser;
    }

    if (status) {
      if (!FOLLOW_UP_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid follow-up status",
        });
      }

      filter.status = status;
    }

    if (followUpType) {
      if (!FOLLOW_UP_TYPES.includes(followUpType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid follow-up type",
        });
      }

      filter.followUpType = followUpType;
    }

    if (lead) {
      if (!isValidId(lead)) {
        return res.status(400).json({
          success: false,
          message: "Invalid lead ID",
        });
      }

      filter.lead = lead;
    }

    if (from || to) {
      filter.scheduledAt = {};

      if (from) {
        const fromDate = new Date(from);

        if (Number.isNaN(fromDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid start date filter",
          });
        }

        filter.scheduledAt.$gte = fromDate;
      }

      if (to) {
        const toDate = new Date(to);

        if (Number.isNaN(toDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid end date filter",
          });
        }

        filter.scheduledAt.$lte = toDate;
      }
    }

    if (overdue === "true") {
      filter.scheduledAt = { $lt: new Date() };
      filter.status = { $in: ["Scheduled", "Rescheduled"] };
    }

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      const matchingLeads = await Lead.find({
        $or: [
          { customerName: { $regex: escapedSearch, $options: "i" } },
          { email: { $regex: escapedSearch, $options: "i" } },
          { phone: { $regex: escapedSearch, $options: "i" } },
        ],
      }).select("_id");

      filter.$or = [
        { notes: { $regex: escapedSearch, $options: "i" } },
        { outcome: { $regex: escapedSearch, $options: "i" } },
        { lead: { $in: matchingLeads.map((item) => item._id) } },
      ];
    }

    const followUps = await populateFollowUp(
      FollowUp.find(filter)
    ).sort({
      scheduledAt: 1,
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: followUps.length,
      followUps,
    });
  } catch (error) {
    console.error("Error fetching follow-ups:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch follow-ups",
    });
  }
};

// GET /api/follow-ups/:id
const getFollowUpById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow-up ID",
      });
    }

    const followUp = await populateFollowUp(
      FollowUp.findById(id)
    );

    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: "Follow-up not found",
      });
    }

    if (
      req.user.role === "employee" &&
      (
        !followUp.assignedUser ||
        String(followUp.assignedUser._id) !== String(req.user._id)
      )
    ) {
      return res.status(404).json({
        success: false,
        message: "Follow-up not found",
      });
    }

    res.status(200).json({
      success: true,
      followUp,
    });
  } catch (error) {
    console.error("Error fetching follow-up:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch follow-up",
    });
  }
};

// POST /api/follow-ups
const createFollowUp = async (req, res) => {
  try {
    const {
      lead,
      followUpType,
      scheduledAt,
      assignedUser,
      notes,
    } = req.body;

    if (!lead || !scheduledAt) {
      return res.status(400).json({
        success: false,
        message: "Lead and scheduled date are required",
      });
    }

    if (!isValidId(lead)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lead ID",
      });
    }

    const existingLead = await Lead.findById(lead);

    if (!existingLead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    if (
      existingLead.status === "Won" ||
      existingLead.status === "Lost"
    ) {
      return res.status(400).json({
        success: false,
        message: "Cannot schedule follow-ups for Won or Lost leads",
      });
    }

    const parsedDate = new Date(scheduledAt);

    if (Number.isNaN(parsedDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow-up date",
      });
    }

    const selectedType = followUpType || "Call";

    if (!FOLLOW_UP_TYPES.includes(selectedType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow-up type",
      });
    }

    if (notes !== undefined && typeof notes !== "string") {
      return res.status(400).json({
        success: false,
        message: "Notes must be a string",
      });
    }

    const employee = await getEmployee(assignedUser);

    const followUp = await FollowUp.create({
      lead,
      followUpType: selectedType,
      scheduledAt: parsedDate,
      assignedTo: employee ? employee.name : "",
      assignedUser: employee ? employee._id : null,
      notes: notes?.trim() || "",
      createdBy: req.user._id,
    });

    const populatedFollowUp = await populateFollowUp(
      FollowUp.findById(followUp._id)
    );

    res.status(201).json({
      success: true,
      message: "Follow-up scheduled successfully",
      followUp: populatedFollowUp,
    });
  } catch (error) {
    console.error("Error creating follow-up:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to schedule follow-up",
    });
  }
};

// PUT /api/follow-ups/:id
const updateFollowUp = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow-up ID",
      });
    }

    const existingFollowUp = await FollowUp.findById(id);

    if (!existingFollowUp) {
      return res.status(404).json({
        success: false,
        message: "Follow-up not found",
      });
    }

    if (
      req.user.role === "employee" &&
      String(existingFollowUp.assignedUser) !== String(req.user._id)
    ) {
      return res.status(404).json({
        success: false,
        message: "Follow-up not found or access denied",
      });
    }

    const adminFields = [
      "lead",
      "followUpType",
      "scheduledAt",
      "assignedUser",
      "status",
      "notes",
      "outcome",
    ];

    const employeeFields = ["status", "notes", "outcome"];

    const allowedFields =
      req.user.role === "admin"
        ? adminFields
        : employeeFields;

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (!Object.keys(updates).length) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    if (updates.lead !== undefined) {
      if (!isValidId(updates.lead)) {
        return res.status(400).json({
          success: false,
          message: "Invalid lead ID",
        });
      }

      const leadExists = await Lead.findById(updates.lead);

      if (!leadExists) {
        return res.status(404).json({
          success: false,
          message: "Lead not found",
        });
      }

      if (["Won", "Lost"].includes(leadExists.status)) {
        return res.status(400).json({
          success: false,
          message: "Cannot assign follow-ups to Won or Lost leads",
        });
      }
    }

    if (updates.followUpType !== undefined) {
      if (!FOLLOW_UP_TYPES.includes(updates.followUpType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid follow-up type",
        });
      }
    }

    if (updates.scheduledAt !== undefined) {
      const parsedDate = new Date(updates.scheduledAt);

      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid follow-up date",
        });
      }

      updates.scheduledAt = parsedDate;

      // Reset reminder history when the schedule changes.
      updates.reminderHistory = {
        upcoming24hSentAt: null,
        due1hSentAt: null,
        overdueSentAt: null,
      };
    }

    if (updates.assignedUser !== undefined) {
      const employee = await getEmployee(updates.assignedUser);

      updates.assignedUser = employee ? employee._id : null;
      updates.assignedTo = employee ? employee.name : "";
    }

    if (updates.status !== undefined) {
      if (!FOLLOW_UP_STATUSES.includes(updates.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid follow-up status",
        });
      }

      if (updates.status === "Completed") {
        updates.completedAt = new Date();
      } else {
        updates.completedAt = null;
      }
    }

    if (updates.notes !== undefined) {
      if (typeof updates.notes !== "string") {
        return res.status(400).json({
          success: false,
          message: "Notes must be a string",
        });
      }

      updates.notes = updates.notes.trim();
    }

    if (updates.outcome !== undefined) {
      if (typeof updates.outcome !== "string") {
        return res.status(400).json({
          success: false,
          message: "Outcome must be a string",
        });
      }

      updates.outcome = updates.outcome.trim();
    }

    const followUp = await FollowUp.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    const populatedFollowUp = await populateFollowUp(
      FollowUp.findById(followUp._id)
    );

    res.status(200).json({
      success: true,
      message: "Follow-up updated successfully",
      followUp: populatedFollowUp,
    });
  } catch (error) {
    console.error("Error updating follow-up:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to update follow-up",
    });
  }
};

// DELETE /api/follow-ups/:id
const deleteFollowUp = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid follow-up ID",
      });
    }

    const followUp = await FollowUp.findById(id);

    if (!followUp) {
      return res.status(404).json({
        success: false,
        message: "Follow-up not found",
      });
    }

    await FollowUp.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Follow-up deleted successfully",
      deletedFollowUpId: followUp._id,
    });
  } catch (error) {
    console.error("Error deleting follow-up:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete follow-up",
    });
  }
};

module.exports = {
  getAllFollowUps,
  getFollowUpById,
  createFollowUp,
  updateFollowUp,
  deleteFollowUp,
};
