
const mongoose = require("mongoose");
const Task = require("../models/Task");
const Lead = require("../models/Lead");
const Project = require("../models/Project");
const User = require("../models/User");

const TASK_TYPES = ["General Task", "Project Milestone"];

const MILESTONE_CATEGORIES = [
  "",
  "Planning",
  "Design",
  "Site Preparation",
  "Foundation",
  "Structural Work",
  "Electrical",
  "Plumbing",
  "Masonry",
  "Flooring",
  "Painting",
  "Interior Work",
  "Material Procurement",
  "Inspection",
  "Handover",
  "Other",
];

const TASK_STATUSES = [
  "Pending",
  "In Progress",
  "Completed",
  "Cancelled",
];

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

const populateTask = (query) =>
  query
    .populate("lead", "customerName email phone")
    .populate("project", "projectName projectType status")
    .populate("assignedUser", "name email")
    .populate("dependencies", "title status dueDate");

// Validate and return an active employee.
const getEmployee = async (employeeId) => {
  if (!employeeId || employeeId === "") return null;

  if (typeof employeeId !== "string" || !isValidId(employeeId)) {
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

// Validate task dependencies.
const validateDependencies = async (
  dependencies,
  currentTaskId = null,
  projectId = null
) => {
  if (!Array.isArray(dependencies)) {
    throw new Error("Dependencies must be an array");
  }

  const uniqueIds = [...new Set(dependencies.map(String))];

  for (const dependencyId of uniqueIds) {
    if (!isValidId(dependencyId)) {
      throw new Error("Invalid dependency task ID");
    }

    if (
      currentTaskId &&
      dependencyId === String(currentTaskId)
    ) {
      throw new Error("A task cannot depend on itself");
    }
  }

  if (uniqueIds.length === 0) return [];

  const dependencyTasks = await Task.find({
    _id: { $in: uniqueIds },
  });

  if (dependencyTasks.length !== uniqueIds.length) {
    throw new Error("One or more dependency tasks were not found");
  }

  if (projectId) {
    const belongsToAnotherProject = dependencyTasks.some(
      (task) =>
        task.project &&
        String(task.project) !== String(projectId)
    );

    if (belongsToAnotherProject) {
      throw new Error(
        "Project tasks can only depend on tasks from the same project"
      );
    }
  }

  return uniqueIds;
};

// GET /api/tasks
const getAllTasks = async (req, res) => {
  try {
    const {
      status,
      priority,
      lead,
      project,
      assignedTo,
      search,
      overdue,
      taskType,
      milestoneCategory,
    } = req.query;

    const filter = {};

    if (req.user.role === "employee") {
      filter.assignedUser = req.user._id;
    }

    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (lead) filter.lead = lead;
    if (project) filter.project = project;
    if (assignedTo) filter.assignedTo = assignedTo;
    if (taskType) filter.taskType = taskType;
    if (milestoneCategory) {
      filter.milestoneCategory = milestoneCategory;
    }

    if (overdue === "true") {
      filter.dueDate = { $lt: new Date() };
      filter.status = { $nin: ["Completed", "Cancelled"] };
    }

    if (search) {
      const escapedSearch = search.replace(
        /[.*+?^${}()|[\]\\]/g,
        "\\$&"
      );

      filter.title = {
        $regex: escapedSearch,
        $options: "i",
      };
    }

    const tasks = await populateTask(Task.find(filter)).sort({
      dueDate: 1,
      createdAt: -1,
    });

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks,
    });
  } catch (error) {
    console.error("Error fetching tasks:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch tasks",
    });
  }
};

// GET /api/tasks/:id
const getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    const task = await populateTask(Task.findById(id));

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    if (
      req.user.role === "employee" &&
      (!task.assignedUser ||
        !task.assignedUser._id.equals(req.user._id))
    ) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    res.status(200).json({
      success: true,
      task,
    });
  } catch (error) {
    console.error("Error fetching task:", error);

    res.status(500).json({
      success: false,
      message: "Unable to fetch task",
    });
  }
};

// POST /api/tasks
const createTask = async (req, res) => {
  try {
    const {
      title,
      description,
      lead,
      project,
      taskType,
      milestoneCategory,
      assignedUser,
      dueDate,
      startDate,
      priority,
      progress,
      dependencies,
      notes,
    } = req.body;

    if (
      typeof title !== "string" ||
      !title.trim() ||
      !dueDate
    ) {
      return res.status(400).json({
        success: false,
        message: "Title and due date are required",
      });
    }

    if (title.trim().length > 150) {
      return res.status(400).json({
        success: false,
        message: "Title cannot exceed 150 characters",
      });
    }

    if (
      description !== undefined &&
      typeof description !== "string"
    ) {
      return res.status(400).json({
        success: false,
        message: "Description must be a string",
      });
    }

    const leadId = lead || null;
    const projectId = project || null;

    if (!leadId && !projectId) {
      return res.status(400).json({
        success: false,
        message: "A lead or project must be selected",
      });
    }

    if (leadId && !isValidId(leadId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid lead ID",
      });
    }

    if (projectId && !isValidId(projectId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID",
      });
    }

    let existingLead = null;
    let existingProject = null;

    if (leadId) {
      existingLead = await Lead.findById(leadId);

      if (!existingLead) {
        return res.status(404).json({
          success: false,
          message: "Lead not found",
        });
      }
    }

    if (projectId) {
      existingProject = await Project.findById(projectId);

      if (!existingProject) {
        return res.status(404).json({
          success: false,
          message: "Project not found",
        });
      }
    }

    const parsedDueDate = new Date(dueDate);

    if (Number.isNaN(parsedDueDate.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Invalid due date",
      });
    }

    let parsedStartDate = null;

    if (startDate) {
      parsedStartDate = new Date(startDate);

      if (Number.isNaN(parsedStartDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid start date",
        });
      }

      if (parsedStartDate > parsedDueDate) {
        return res.status(400).json({
          success: false,
          message: "Start date cannot be after the due date",
        });
      }
    }

    if (
      priority !== undefined &&
      !["Low", "Medium", "High"].includes(priority)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid task priority",
      });
    }

    const selectedTaskType = taskType || "General Task";

    if (!TASK_TYPES.includes(selectedTaskType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task type",
      });
    }

    const selectedCategory = milestoneCategory || "";

    if (!MILESTONE_CATEGORIES.includes(selectedCategory)) {
      return res.status(400).json({
        success: false,
        message: "Invalid milestone category",
      });
    }

    if (
      selectedTaskType === "Project Milestone" &&
      !projectId
    ) {
      return res.status(400).json({
        success: false,
        message: "Project milestones require a project",
      });
    }

    const parsedProgress =
      progress === undefined ? 0 : Number(progress);

    if (
      !Number.isFinite(parsedProgress) ||
      parsedProgress < 0 ||
      parsedProgress > 100
    ) {
      return res.status(400).json({
        success: false,
        message: "Progress must be between 0 and 100",
      });
    }

    const employee = await getEmployee(assignedUser);

    const validatedDependencies = await validateDependencies(
      dependencies || [],
      null,
      projectId
    );

    const task = await Task.create({
      title: title.trim(),
      description: description?.trim() || "",
      lead: leadId,
      project: projectId,
      taskType: selectedTaskType,
      milestoneCategory: selectedCategory,
      assignedTo: employee ? employee.name : "",
      assignedUser: employee ? employee._id : null,
      dueDate: parsedDueDate,
      startDate: parsedStartDate,
      priority: priority || "Medium",
      progress: parsedProgress,
      dependencies: validatedDependencies,
      notes: notes?.trim() || "",
      status: parsedProgress > 0 ? "In Progress" : "Pending",
      actualStartDate:
        parsedProgress > 0 ? new Date() : null,
    });

    const populatedTask = await populateTask(
      Task.findById(task._id)
    );

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      task: populatedTask,
    });
  } catch (error) {
    console.error("Error creating task:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to create task",
    });
  }
};

// PUT /api/tasks/:id
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    const existingTask = await Task.findById(id);

    if (!existingTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    if (
      req.user.role === "employee" &&
      (!existingTask.assignedUser ||
        !existingTask.assignedUser.equals(req.user._id))
    ) {
      return res.status(404).json({
        success: false,
        message: "Task not found or access denied",
      });
    }

    const adminFields = [
      "title",
      "description",
      "lead",
      "project",
      "taskType",
      "milestoneCategory",
      "assignedUser",
      "dueDate",
      "startDate",
      "priority",
      "status",
      "progress",
      "dependencies",
      "notes",
    ];

    const allowedFields =
      req.user.role === "admin"
        ? adminFields
        : ["status", "progress", "notes"];

    const updates = {};

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided for update",
      });
    }

    if (updates.title !== undefined) {
      if (
        typeof updates.title !== "string" ||
        !updates.title.trim() ||
        updates.title.trim().length > 150
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid task title",
        });
      }

      updates.title = updates.title.trim();
    }

    if (updates.description !== undefined) {
      if (typeof updates.description !== "string") {
        return res.status(400).json({
          success: false,
          message: "Description must be a string",
        });
      }

      updates.description = updates.description.trim();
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

    if (updates.lead !== undefined) {
      if (updates.lead === "" || updates.lead === null) {
        updates.lead = null;
      } else {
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
      }
    }

    if (updates.project !== undefined) {
      if (updates.project === "" || updates.project === null) {
        updates.project = null;
      } else {
        if (!isValidId(updates.project)) {
          return res.status(400).json({
            success: false,
            message: "Invalid project ID",
          });
        }

        const projectExists = await Project.findById(
          updates.project
        );

        if (!projectExists) {
          return res.status(404).json({
            success: false,
            message: "Project not found",
          });
        }
      }
    }

    const finalProjectId =
      updates.project !== undefined
        ? updates.project
        : existingTask.project;

    const finalLeadId =
      updates.lead !== undefined
        ? updates.lead
        : existingTask.lead;

    if (!finalProjectId && !finalLeadId) {
      return res.status(400).json({
        success: false,
        message: "A task must be associated with a lead or project",
      });
    }

    if (updates.taskType !== undefined) {
      if (!TASK_TYPES.includes(updates.taskType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task type",
        });
      }
    }

    if (updates.milestoneCategory !== undefined) {
      if (!MILESTONE_CATEGORIES.includes(updates.milestoneCategory)) {
        return res.status(400).json({
          success: false,
          message: "Invalid milestone category",
        });
      }
    }

    const finalTaskType =
      updates.taskType || existingTask.taskType;

    if (
      finalTaskType === "Project Milestone" &&
      !finalProjectId
    ) {
      return res.status(400).json({
        success: false,
        message: "Project milestones require a project",
      });
    }

    if (updates.assignedUser !== undefined) {
      const employee = await getEmployee(updates.assignedUser);

      updates.assignedUser = employee ? employee._id : null;
      updates.assignedTo = employee ? employee.name : "";
    }

    if (updates.priority !== undefined) {
      if (!["Low", "Medium", "High"].includes(updates.priority)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task priority",
        });
      }
    }

    if (updates.status !== undefined) {
      if (!TASK_STATUSES.includes(updates.status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid task status",
        });
      }
    }

    if (updates.progress !== undefined) {
      updates.progress = Number(updates.progress);

      if (
        !Number.isFinite(updates.progress) ||
        updates.progress < 0 ||
        updates.progress > 100
      ) {
        return res.status(400).json({
          success: false,
          message: "Progress must be between 0 and 100",
        });
      }
    }

    if (updates.dueDate !== undefined) {
      const parsedDate = new Date(updates.dueDate);

      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid due date",
        });
      }

      updates.dueDate = parsedDate;
    }

    if (updates.startDate !== undefined) {
      if (!updates.startDate) {
        updates.startDate = null;
      } else {
        const parsedDate = new Date(updates.startDate);

        if (Number.isNaN(parsedDate.getTime())) {
          return res.status(400).json({
            success: false,
            message: "Invalid start date",
          });
        }

        updates.startDate = parsedDate;
      }
    }

    const finalDueDate = updates.dueDate || existingTask.dueDate;
    const finalStartDate =
      updates.startDate !== undefined
        ? updates.startDate
        : existingTask.startDate;

    if (finalStartDate && finalStartDate > finalDueDate) {
      return res.status(400).json({
        success: false,
        message: "Start date cannot be after the due date",
      });
    }

    if (updates.dependencies !== undefined) {
      updates.dependencies = await validateDependencies(
        updates.dependencies,
        id,
        finalProjectId
      );
    }

    const finalDependencies =
      updates.dependencies || existingTask.dependencies;

    const finalStatus =
      updates.status || existingTask.status;

    if (finalStatus === "Completed" && finalDependencies.length) {
      const dependencyTasks = await Task.find({
        _id: { $in: finalDependencies },
      }).select("status");

      const incompleteDependency = dependencyTasks.some(
        (dependency) => dependency.status !== "Completed"
      );

      if (incompleteDependency) {
        return res.status(400).json({
          success: false,
          message:
            "Complete all dependent tasks before completing this task",
        });
      }
    }

    if (updates.status === "In Progress" && !existingTask.actualStartDate) {
      updates.actualStartDate = new Date();
    }

    if (updates.status === "Completed") {
      updates.completedAt = new Date();
      updates.progress = 100;
    } else if (
      updates.status === "Pending" ||
      updates.status === "Cancelled"
    ) {
      updates.completedAt = null;

      if (updates.status === "Pending") {
        updates.progress = 0;
        updates.actualStartDate = null;
      }
    }

    if (updates.progress === 100) {
      if (finalDependencies.length) {
        const dependencyTasks = await Task.find({
          _id: { $in: finalDependencies },
        }).select("status");

        if (
          dependencyTasks.some(
            (dependency) => dependency.status !== "Completed"
          )
        ) {
          return res.status(400).json({
            success: false,
            message:
              "Complete all dependent tasks before setting progress to 100%",
          });
        }
      }

      updates.status = "Completed";
      updates.completedAt = new Date();
    } else if (
      updates.progress > 0 &&
      !updates.status &&
      existingTask.status === "Pending"
    ) {
      updates.status = "In Progress";
      updates.actualStartDate =
        existingTask.actualStartDate || new Date();
    }

    const task = await Task.findByIdAndUpdate(
      id,
      { $set: updates },
      { new: true, runValidators: true }
    );

    const populatedTask = await populateTask(
      Task.findById(task._id)
    );

    res.status(200).json({
      success: true,
      message: "Task updated successfully",
      task: populatedTask,
    });
  } catch (error) {
    console.error("Error updating task:", error);

    res.status(400).json({
      success: false,
      message: error.message || "Unable to update task",
    });
  }
};

// DELETE /api/tasks/:id
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }

    const task = await Task.findById(id);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const dependentTask = await Task.findOne({
      dependencies: task._id,
    });

    if (dependentTask) {
      return res.status(400).json({
        success: false,
        message:
          "This task is a dependency of another task. Remove that dependency before deleting it.",
      });
    }

    await Task.findByIdAndDelete(id);

    res.status(200).json({
      success: true,
      message: "Task deleted successfully",
      deletedTaskId: task._id,
    });
  } catch (error) {
    console.error("Error deleting task:", error);

    res.status(500).json({
      success: false,
      message: "Unable to delete task",
    });
  }
};

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
};
