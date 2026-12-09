
const express = require("express");
const router = express.Router();

const {
    login,
    getMe,
    registerEmployee,
    getEmployees,
    getAllEmployees,
    updateEmployeeStatus,
} = require("../controllers/authController");

const {
    protect,
    authorizeRoles,
} = require("../middleware/authMiddleware");

router.post("/login", login);

router.get("/me", protect, getMe);

router.post(
    "/register-employee",
    protect,
    authorizeRoles("admin"),
    registerEmployee
);

// Active employees only — used by lead assignment
router.get(
    "/employees",
    protect,
    authorizeRoles("admin"),
    getEmployees
);

// All employees — used by employee management
router.get(
    "/employees/manage",
    protect,
    authorizeRoles("admin"),
    getAllEmployees
);

// Activate or deactivate an employee
router.patch(
    "/employees/:id/status",
    protect,
    authorizeRoles("admin"),
    updateEmployeeStatus
);

module.exports = router;
