
const mongoose = require("mongoose");
const Task = require("../models/Task");
const Lead = require("../models/Lead");

// GET /api/tasks
const getAllTasks = async (req, res) => {
    try {
        const { status, priority, lead, assignedTo, search, overdue } = req.query;

        const filter = {};

        if (status) filter.status = status;
        if (priority) filter.priority = priority;
        if (lead) filter.lead = lead;
        if (assignedTo) filter.assignedTo = assignedTo;

        if (overdue === "true") {
            filter.dueDate = { $lt: new Date() };
            filter.status = { $nin: ["Completed", "Cancelled"] };
        }

        if (search) {
            const escapedSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            filter.title = {
                $regex: escapedSearch,
                $options: "i",
            };
        }

        const tasks = await Task.find(filter)
            .populate("lead", "customerName email phone")
            .sort({ dueDate: 1, createdAt: -1 });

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

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID",
            });
        }

        const task = await Task.findById(id)
            .populate("lead", "customerName email phone");

        if (!task) {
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
            assignedTo,
            dueDate,
            priority,
        } = req.body;

        if (!title || !lead || !dueDate) {
            return res.status(400).json({
                success: false,
                message: "Title, lead, and due date are required",
            });
        }

        if (!mongoose.Types.ObjectId.isValid(lead)) {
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

        const parsedDueDate = new Date(dueDate);

        if (Number.isNaN(parsedDueDate.getTime())) {
            return res.status(400).json({
                success: false,
                message: "Invalid due date",
            });
        }

        const task = await Task.create({
            title,
            description,
            lead,
            assignedTo,
            dueDate: parsedDueDate,
            priority,
        });

        const populatedTask = await Task.findById(task._id)
            .populate("lead", "customerName email phone");

        res.status(201).json({
            success: true,
            message: "Task created successfully",
            task: populatedTask,
        });
    } catch (error) {
        console.error("Error creating task:", error);

        res.status(500).json({
            success: false,
            message: "Unable to create task",
        });
    }
};

// PUT /api/tasks/:id
const updateTask = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID",
            });
        }

        const allowedFields = [
            "title",
            "description",
            "lead",
            "assignedTo",
            "dueDate",
            "priority",
            "status",
        ];

        const updates = {};

        allowedFields.forEach((field) => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        if (updates.lead) {
            if (!mongoose.Types.ObjectId.isValid(updates.lead)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid lead ID",
                });
            }

            const existingLead = await Lead.findById(updates.lead);

            if (!existingLead) {
                return res.status(404).json({
                    success: false,
                    message: "Lead not found",
                });
            }
        }

        if (updates.dueDate) {
            const parsedDueDate = new Date(updates.dueDate);

            if (Number.isNaN(parsedDueDate.getTime())) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid due date",
                });
            }

            updates.dueDate = parsedDueDate;
        }

        if (updates.status === "Completed") {
            updates.completedAt = new Date();
        } else if (updates.status) {
            updates.completedAt = null;
        }

        const task = await Task.findByIdAndUpdate(
            id,
            { $set: updates },
            { new: true, runValidators: true }
        ).populate("lead", "customerName email phone");

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found",
            });
        }

        res.status(200).json({
            success: true,
            message: "Task updated successfully",
            task,
        });
    } catch (error) {
        console.error("Error updating task:", error);

        res.status(500).json({
            success: false,
            message: "Unable to update task",
        });
    }
};

// DELETE /api/tasks/:id
const deleteTask = async (req, res) => {
    try {
        const { id } = req.params;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid task ID",
            });
        }

        const task = await Task.findByIdAndDelete(id);

        if (!task) {
            return res.status(404).json({
                success: false,
                message: "Task not found",
            });
        }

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
