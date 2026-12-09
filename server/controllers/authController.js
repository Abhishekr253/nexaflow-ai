
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const User = require("../models/User");

const generateToken = (userId) => {
    if (!process.env.JWT_SECRET) {
        throw new Error("JWT_SECRET is not configured");
    }

    return jwt.sign(
        { id: userId },
        process.env.JWT_SECRET,
        { expiresIn: "1d" }
    );
};

// Admin and employee login
const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        if (
            typeof email !== "string" ||
            typeof password !== "string" ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Email and password are required",
            });
        }

        const user = await User.findOne({
            email: email.trim().toLowerCase(),
        }).select("+password");

        if (!user || !user.isActive) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        const passwordMatches = await bcrypt.compare(
            password,
            user.password
        );

        if (!passwordMatches) {
            return res.status(401).json({
                success: false,
                message: "Invalid email or password",
            });
        }

        user.lastLogin = new Date();
        await user.save();

        const token = generateToken(user._id);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
            },
        });
    } catch (error) {
        next(error);
    }
};

// Get currently logged-in user
const getMe = async (req, res) => {
    return res.status(200).json({
        success: true,
        user: {
            id: req.user._id,
            name: req.user.name,
            email: req.user.email,
            role: req.user.role,
        },
    });
};

// Admin creates employee accounts
const registerEmployee = async (req, res, next) => {
    try {
        const { name, email, password } = req.body;

        if (
            typeof name !== "string" ||
            typeof email !== "string" ||
            typeof password !== "string" ||
            !name.trim() ||
            !email.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Name, email and password are required",
            });
        }

        if (name.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: "Name cannot exceed 100 characters",
            });
        }

        if (password.length < 8 || password.length > 72) {
            return res.status(400).json({
                success: false,
                message: "Password must be between 8 and 72 characters",
            });
        }

        const normalizedEmail = email.trim().toLowerCase();
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (
            normalizedEmail.length > 254 ||
            !emailPattern.test(normalizedEmail)
        ) {
            return res.status(400).json({
                success: false,
                message: "Please provide a valid email address",
            });
        }

        const existingUser = await User.findOne({
            email: normalizedEmail,
        });

        if (existingUser) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        const employee = await User.create({
            name: name.trim(),
            email: normalizedEmail,
            password,
            role: "employee",
            createdBy: req.user._id,
        });

        return res.status(201).json({
            success: true,
            message: "Employee account created successfully",
            employee: {
                _id: employee._id,
                name: employee.name,
                email: employee.email,
                role: employee.role,
                isActive: employee.isActive,
                createdAt: employee.createdAt,
                lastLogin: employee.lastLogin,
            },
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists",
            });
        }

        next(error);
    }
};

// Active employees only — used by lead assignment
const getEmployees = async (req, res, next) => {
    try {
        const employees = await User.find({
            role: "employee",
            isActive: true,
        })
            .select("name email role")
            .sort({ name: 1 });

        return res.status(200).json({
            success: true,
            count: employees.length,
            employees,
        });
    } catch (error) {
        next(error);
    }
};

// All employees — admin employee management page
const getAllEmployees = async (req, res, next) => {
    try {
        const employees = await User.find({
            role: "employee",
        })
            .select("name email role isActive createdAt lastLogin")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: employees.length,
            employees,
        });
    } catch (error) {
        next(error);
    }
};

// Activate or deactivate an employee account
const updateEmployeeStatus = async (req, res, next) => {
    try {
        const { id } = req.params;
        const { isActive } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid employee ID",
            });
        }

        if (typeof isActive !== "boolean") {
            return res.status(400).json({
                success: false,
                message: "isActive must be true or false",
            });
        }

        const employee = await User.findOne({
            _id: id,
            role: "employee",
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Employee not found",
            });
        }

        employee.isActive = isActive;
        await employee.save();

        return res.status(200).json({
            success: true,
            message: isActive
                ? "Employee account activated successfully"
                : "Employee account deactivated successfully",
            employee: {
                _id: employee._id,
                name: employee.name,
                email: employee.email,
                role: employee.role,
                isActive: employee.isActive,
                createdAt: employee.createdAt,
                lastLogin: employee.lastLogin,
            },
        });
    } catch (error) {
        next(error);
    }
};

module.exports = {
    login,
    getMe,
    registerEmployee,
    getEmployees,
    getAllEmployees,
    updateEmployeeStatus,
};
