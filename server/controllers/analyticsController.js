
const Lead = require("../models/Lead");
const Task = require("../models/Task");
const User = require("../models/User");

const getAnalytics = async (req, res) => {
    try {
        const [leads, tasks, employees] = await Promise.all([
            Lead.find()
                .select("priority category customerIntent createdAt assignedUser")
                .lean(),

            Task.find()
                .select("status dueDate assignedUser")
                .lean(),

            User.find({ role: "employee" })
                .select("name email isActive")
                .lean(),
        ]);

        // Lead priority distribution
        const priorityDistribution = {
            High: 0,
            Medium: 0,
            Low: 0,
            Unclassified: 0,
        };

        // Lead category distribution
        const categoryDistribution = {};

        // Customer intent distribution
        const intentDistribution = {
            "Ready to discuss": 0,
            Researching: 0,
            Unclear: 0,
        };

        let classified = 0;
        let unclassified = 0;

        leads.forEach((lead) => {
            const priority = lead.priority;

            if (priorityDistribution[priority] !== undefined) {
                priorityDistribution[priority]++;
            } else {
                priorityDistribution.Unclassified++;
            }

            const category = lead.category || "Unclassified";

            categoryDistribution[category] =
                (categoryDistribution[category] || 0) + 1;

            const intent = lead.customerIntent || "Unclear";

            if (intentDistribution[intent] !== undefined) {
                intentDistribution[intent]++;
            } else {
                intentDistribution.Unclear++;
            }

            if (lead.category && lead.priority) {
                classified++;
            } else {
                unclassified++;
            }
        });

        // Last 7 calendar days using India timezone
        const leadTrends = [];

        const indiaToday = new Date(
            Date.now() + 330 * 60 * 1000
        );

        for (let i = 6; i >= 0; i--) {
            const dayStartUtc = Date.UTC(
                indiaToday.getUTCFullYear(),
                indiaToday.getUTCMonth(),
                indiaToday.getUTCDate() - i
            );

            const dayStart =
                dayStartUtc - 330 * 60 * 1000;

            const nextDayStart =
                dayStart + 24 * 60 * 60 * 1000;

            const count = leads.filter((lead) => {
                const createdAt = lead.createdAt
                    ? new Date(lead.createdAt)
                    : lead._id.getTimestamp();

                const timestamp = createdAt.getTime();

                return (
                    timestamp >= dayStart &&
                    timestamp < nextDayStart
                );
            }).length;

            const date = new Date(dayStart);

            leadTrends.push({
                date: date.toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    timeZone: "Asia/Kolkata",
                }),
                count,
            });
        }

        // Task status distribution
        const taskStatusDistribution = {
            Pending: 0,
            "In Progress": 0,
            Completed: 0,
            Cancelled: 0,
        };

        const now = new Date();

        let overdueTasks = 0;

        tasks.forEach((task) => {
            if (taskStatusDistribution[task.status] !== undefined) {
                taskStatusDistribution[task.status]++;
            }

            if (
                task.dueDate &&
                new Date(task.dueDate) < now &&
                !["Completed", "Cancelled"].includes(task.status)
            ) {
                overdueTasks++;
            }
        });

        // Employee performance
        const employeePerformance = employees.map((employee) => {
            const employeeId = employee._id.toString();

            const assignedLeads = leads.filter(
                (lead) =>
                    lead.assignedUser?.toString() === employeeId
            ).length;

            const employeeTasks = tasks.filter(
                (task) =>
                    task.assignedUser?.toString() === employeeId
            );

            const completedTasks = employeeTasks.filter(
                (task) => task.status === "Completed"
            ).length;

            return {
                _id: employee._id,
                name: employee.name,
                email: employee.email,
                isActive: employee.isActive,
                assignedLeads,
                totalTasks: employeeTasks.length,
                completedTasks,
            };
        });

        const activeEmployees = employees.filter(
            (employee) => employee.isActive
        ).length;

        res.status(200).json({
            success: true,
            analytics: {
                totalLeads: leads.length,

                priorityDistribution,
                categoryDistribution,
                intentDistribution,

                classification: {
                    classified,
                    unclassified,
                },

                leadTrends,

                totalTasks: tasks.length,
                taskStatusDistribution,
                overdueTasks,

                totalEmployees: employees.length,
                activeEmployees,
                employeePerformance,
            },
        });
    } catch (error) {
        console.error("Error fetching analytics:", error);

        res.status(500).json({
            success: false,
            message: "Failed to fetch analytics data",
        });
    }
};

module.exports = {
    getAnalytics,
};
