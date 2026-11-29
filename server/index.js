const express = require("express");
const cors = require("cors");
require("dotenv").config();

const leadRoutes = require("./routes/leadRoutes");
const systemRoutes = require("./routes/systemRoutes");
const n8nRoutes = require("./routes/n8nRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const taskRoutes = require("./routes/taskRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const reminderRoutes = require("./routes/reminderRoutes");

const connectDB = require("./config/db");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "NexaFlow AI API is running",
  });
});

app.use("/api/leads", leadRoutes);
app.use("/api/system", systemRoutes);
app.use("/api/n8n", n8nRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reminders", reminderRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized error handler
app.use((err, req, res, next) => {
  console.error("API Error:", err.message);

  const statusCode = err.statusCode || err.status || 500;

  res.status(statusCode).json({
    success: false,
    message:
      statusCode >= 500
        ? "Internal server error. Please try again later."
        : err.message || "Request failed.",
  });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    app.listen(PORT, () => {
      console.log(`NexaFlow API running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start NexaFlow API:", error.message);
    process.exit(1);
  }
};

startServer();
