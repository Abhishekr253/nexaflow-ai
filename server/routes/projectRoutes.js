
const express = require("express");

const {
  getAllProjects,
  getProjectById,
  convertLeadToProject,
  updateProject,
  deleteProject,
} = require("../controllers/projectController");

const {
  protect,
  authorizeRoles,
} = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

// Admin and employee access (controller enforces project ownership).
router.get("/", getAllProjects);
router.get("/:id", getProjectById);

// Admin-only operations.
router.post(
  "/convert/:leadId",
  authorizeRoles("admin"),
  convertLeadToProject
);

router.put("/:id", updateProject);

router.delete("/:id", authorizeRoles("admin"), deleteProject);

module.exports = router;
