
const mongoose = require("mongoose");
const Project = require("../models/Project");
const Lead = require("../models/Lead");
const User = require("../models/User");

// GET /api/projects
const getAllProjects = async (req, res) => {
  try {
    const { status, search, projectType } = req.query;

    const filter = {};

    if (status) filter.status = status;
    if (projectType) filter.projectType = projectType;

    // Employees can only see projects assigned to them.
    if (req.user.role === "employee") {
      filter.$or = [
        { projectManager: req.user._id },
        { teamMembers: req.user._id },
      ];
    }

    if (search) {
      const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

      const matchingLeads = await Lead.find({
        $or: [
          { customerName: { $regex: escapedSearch, $options: "i" } },
          { email: { $regex: escapedSearch, $options: "i" } },
        ],
      }).select("_id");

      filter.$and = [
        {
          $or: [
            { projectName: { $regex: escapedSearch, $options: "i" } },
            { lead: { $in: matchingLeads.map((lead) => lead._id) } },
          ],
        },
      ];
    }

    const projects = await Project.find(filter)
      .populate("lead", "customerName email phone projectLocation projectType propertyType")
      .populate("projectManager", "name email")
      .populate("teamMembers", "name email")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: projects.length,
      projects,
    });
  } catch (error) {
    console.error("Error fetching projects:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch projects",
    });
  }
};

// GET /api/projects/:id
const getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    const project = await Project.findById(id)
      .populate("lead", "customerName email phone requirement projectLocation projectType propertyType propertyArea budgetMin budgetMax timeline")
      .populate("projectManager", "name email")
      .populate("teamMembers", "name email");

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (req.user.role === "employee") {
      const isAssigned =
        project.projectManager?._id.equals(req.user._id) ||
        project.teamMembers.some((member) =>
          member._id.equals(req.user._id)
        );

      if (!isAssigned) {
        return res.status(404).json({
          success: false,
          message: "Project not found",
        });
      }
    }

    return res.status(200).json({
      success: true,
      project,
    });
  } catch (error) {
    console.error("Error fetching project:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch project",
    });
  }
};

// POST /api/projects/convert/:leadId
// Admin converts an accepted lead into a project.
const convertLeadToProject = async (req, res) => {
  try {
    const { leadId } = req.params;
    const {
      projectName,
      projectType,
      estimatedBudget,
      projectManager,
      teamMembers,
      startDate,
      expectedEndDate,
      description,
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(leadId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lead ID",
      });
    }

    if (!projectName || typeof projectName !== "string" || !projectName.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project name is required",
      });
    }

    if (projectName.trim().length > 200) {
      return res.status(400).json({
        success: false,
        message: "Project name cannot exceed 200 characters",
      });
    }

    const lead = await Lead.findById(leadId);

    if (!lead) {
      return res.status(404).json({
        success: false,
        message: "Lead not found",
      });
    }

    // Only won leads can be converted into projects.
if (lead.status !== "Won") {
  return res.status(400).json({
    success: false,
    message: "Only won leads can be converted into projects",
  });
}

    const existingProject = await Project.findOne({ lead: leadId });

    if (existingProject) {
      return res.status(409).json({
        success: false,
        message: "This lead has already been converted into a project",
        projectId: existingProject._id,
      });
    }

    const allowedProjectTypes = [
      "Construction",
      "Interior Design",
      "Renovation",
      "Commercial Fit-out",
      "Other",
    ];

    if (projectType && !allowedProjectTypes.includes(projectType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project type",
      });
    }

    const budget = Number(estimatedBudget ?? 0);

    if (!Number.isFinite(budget) || budget < 0) {
      return res.status(400).json({
        success: false,
        message: "Estimated budget must be a valid non-negative number",
      });
    }

    const parseOptionalDate = (value, fieldName) => {
      if (value === undefined || value === null || value === "") {
        return null;
      }

      const date = new Date(value);

      if (Number.isNaN(date.getTime())) {
        throw new Error(`Invalid ${fieldName}`);
      }

      return date;
    };

    const parsedStartDate = parseOptionalDate(startDate, "start date");
    const parsedExpectedEndDate = parseOptionalDate(
      expectedEndDate,
      "expected end date"
    );

    if (
      parsedStartDate &&
      parsedExpectedEndDate &&
      parsedExpectedEndDate < parsedStartDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Expected end date cannot be before the start date",
      });
    }

    let manager = null;

    if (projectManager) {
      if (!mongoose.Types.ObjectId.isValid(projectManager)) {
        return res.status(400).json({
          success: false,
          message: "Invalid project manager ID",
        });
      }

      manager = await User.findOne({
        _id: projectManager,
        role: "employee",
        isActive: true,
      });

      if (!manager) {
        return res.status(404).json({
          success: false,
          message: "Active project manager not found",
        });
      }
    }

    let members = [];

    if (teamMembers !== undefined) {
      if (!Array.isArray(teamMembers)) {
        return res.status(400).json({
          success: false,
          message: "Team members must be an array",
        });
      }

      const uniqueIds = [...new Set(teamMembers.map(String))];

      if (uniqueIds.some((memberId) => !mongoose.Types.ObjectId.isValid(memberId))) {
        return res.status(400).json({
          success: false,
          message: "Invalid team member ID",
        });
      }

      members = await User.find({
        _id: { $in: uniqueIds },
        role: "employee",
        isActive: true,
      });

      if (members.length !== uniqueIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more team members are invalid or inactive",
        });
      }
    }

    const project = await Project.create({
      lead: lead._id,
      projectName: projectName.trim(),
      projectType: projectType || lead.projectType || "Other",
      estimatedBudget: budget,
      projectManager: manager?._id || null,
      teamMembers: members.map((member) => member._id),
      startDate: parsedStartDate,
      expectedEndDate: parsedExpectedEndDate,
      description: typeof description === "string" ? description.trim() : "",
    });

    const populatedProject = await Project.findById(project._id)
      .populate("lead", "customerName email phone projectLocation projectType propertyType")
      .populate("projectManager", "name email")
      .populate("teamMembers", "name email");

    return res.status(201).json({
      success: true,
      message: "Lead converted into project successfully",
      project: populatedProject,
    });
  } catch (error) {
    // Handles duplicate lead conversion, including concurrent requests.
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "This lead has already been converted into a project",
      });
    }

    if (error.message?.startsWith("Invalid ")) {
      return res.status(400).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Error converting lead:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to convert lead into project",
    });
  }
};

// PUT /api/projects/:id
const updateProject = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    const allowedFields = [
      "projectName",
      "projectType",
      "status",
      "progress",
      "estimatedBudget",
      "startDate",
      "expectedEndDate",
      "actualEndDate",
      "description",
      "projectManager",
      "teamMembers",
    ];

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

    const project = await Project.findById(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    if (req.user.role === "employee") {
      const isAssigned =
        project.projectManager?.equals(req.user._id) ||
        project.teamMembers.some((member) => member.equals(req.user._id));

      if (!isAssigned) {
        return res.status(404).json({
          success: false,
          message: "Project not found",
        });
      }

      // Employees can update progress and status only.
      const employeeFields = ["status", "progress"];

      if (Object.keys(updates).some((field) => !employeeFields.includes(field))) {
        return res.status(403).json({
          success: false,
          message: "Employees can only update project status and progress",
        });
      }
    }

    if (
      updates.projectName !== undefined &&
      (typeof updates.projectName !== "string" ||
        !updates.projectName.trim() ||
        updates.projectName.trim().length > 200)
    ) {
      return res.status(400).json({
        success: false,
        message: "Project name must be valid and cannot exceed 200 characters",
      });
    }

    if (updates.projectName !== undefined) {
      updates.projectName = updates.projectName.trim();
    }

    if (
      updates.projectType !== undefined &&
      !["Construction", "Interior Design", "Renovation", "Commercial Fit-out", "Other"].includes(updates.projectType)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project type",
      });
    }

    if (
      updates.status !== undefined &&
      !["Planning", "In Progress", "On Hold", "Completed", "Cancelled"].includes(updates.status)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project status",
      });
    }

    if (updates.progress !== undefined) {
      const progress = Number(updates.progress);

      if (!Number.isFinite(progress) || progress < 0 || progress > 100) {
        return res.status(400).json({
          success: false,
          message: "Progress must be between 0 and 100",
        });
      }

      updates.progress = progress;
    }

    if (updates.estimatedBudget !== undefined) {
      const budget = Number(updates.estimatedBudget);

      if (!Number.isFinite(budget) || budget < 0) {
        return res.status(400).json({
          success: false,
          message: "Estimated budget must be a non-negative number",
        });
      }

      updates.estimatedBudget = budget;
    }

    for (const field of ["startDate", "expectedEndDate", "actualEndDate"]) {
      if (updates[field] !== undefined) {
        if (updates[field] === null || updates[field] === "") {
          updates[field] = null;
        } else {
          const date = new Date(updates[field]);

          if (Number.isNaN(date.getTime())) {
            return res.status(400).json({
              success: false,
              message: `Invalid ${field}`,
            });
          }

          updates[field] = date;
        }
      }
    }

    if (updates.projectManager !== undefined) {
      if (updates.projectManager === null || updates.projectManager === "") {
        updates.projectManager = null;
      } else {
        if (!mongoose.Types.ObjectId.isValid(updates.projectManager)) {
          return res.status(400).json({
            success: false,
            message: "Invalid project manager ID",
          });
        }

        const manager = await User.findOne({
          _id: updates.projectManager,
          role: "employee",
          isActive: true,
        });

        if (!manager) {
          return res.status(404).json({
            success: false,
            message: "Active project manager not found",
          });
        }

        updates.projectManager = manager._id;
      }
    }

    if (updates.teamMembers !== undefined) {
      if (!Array.isArray(updates.teamMembers)) {
        return res.status(400).json({
          success: false,
          message: "Team members must be an array",
        });
      }

      const uniqueIds = [...new Set(updates.teamMembers.map(String))];

      if (uniqueIds.some((memberId) => !mongoose.Types.ObjectId.isValid(memberId))) {
        return res.status(400).json({
          success: false,
          message: "Invalid team member ID",
        });
      }

      const members = await User.find({
        _id: { $in: uniqueIds },
        role: "employee",
        isActive: true,
      });

      if (members.length !== uniqueIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more team members are invalid or inactive",
        });
      }

      updates.teamMembers = members.map((member) => member._id);
    }

    if (
      updates.description !== undefined &&
      typeof updates.description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be a string",
      });
    }

    if (updates.description !== undefined) {
      updates.description = updates.description.trim();
    }

    const resultingStartDate =
      updates.startDate !== undefined ? updates.startDate : project.startDate;

    const resultingEndDate =
      updates.expectedEndDate !== undefined
        ? updates.expectedEndDate
        : project.expectedEndDate;

    if (
      resultingStartDate &&
      resultingEndDate &&
      resultingEndDate < resultingStartDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Expected end date cannot be before the start date",
      });
    }

    if (updates.status === "Completed") {
      updates.progress = 100;
      updates.actualEndDate = updates.actualEndDate || new Date();
    }

    const updatedProject = await Project.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    )
      .populate("lead", "customerName email phone projectLocation projectType propertyType")
      .populate("projectManager", "name email")
      .populate("teamMembers", "name email");

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      project: updatedProject,
    });
  } catch (error) {
    console.error("Error updating project:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update project",
    });
  }
};

// DELETE /api/projects/:id
const deleteProject = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    const project = await Project.findByIdAndDelete(id);

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Project deleted successfully",
      deletedProjectId: project._id,
    });
  } catch (error) {
    console.error("Error deleting project:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to delete project",
    });
  }
};

module.exports = {
  getAllProjects,
  getProjectById,
  convertLeadToProject,
  updateProject,
  deleteProject,
};
