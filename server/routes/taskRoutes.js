
const express = require("express");

const {
    getAllTasks,
    getTaskById,
    createTask,
    updateTask,
    deleteTask,
} = require("../controllers/taskController");

const {
    protect,
    authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

// Admin and employee access (controller will enforce task ownership)
router.get("/", getAllTasks);
router.get("/:id", getTaskById);

// Admin-only operations
router.post("/", authorizeRoles("admin"), createTask);
router.delete("/:id", authorizeRoles("admin"), deleteTask);

// Controller will restrict which fields employees can update
router.put("/:id", updateTask);

module.exports = router;
