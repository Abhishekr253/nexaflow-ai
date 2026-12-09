const express = require("express");
const cors = require("cors");
const path = require("path");

require("dotenv").config({
    path: path.resolve(__dirname, ".env"),
});

const leadRoutes = require("./routes/leadRoutes");
const systemRoutes = require("./routes/systemRoutes");
const n8nRoutes = require("./routes/n8nRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const taskRoutes = require("./routes/taskRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const reminderRoutes = require("./routes/reminderRoutes");
const knowledgeRoutes = require("./routes/knowledgeRoutes");
const authRoutes = require("./routes/authRoutes");
const publicLeadRoutes = require("./routes/publicLeadRoutes");
const employeeWorkAssistantRoutes = require("./routes/employeeWorkAssistantRoutes");
const projectRoutes = require("./routes/projectRoutes");
const siteVisitRoutes = require("./routes/siteVisitRoutes");
const quotationRoutes = require("./routes/quotationRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const projectDocumentRoutes = require("./routes/projectDocumentRoutes");
const followUpRoutes = require("./routes/followUpRoutes");
const whatsappRoutes = require("./routes/whatsappRoutes");

const connectDB = require("./config/db");

const app = express();

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "https://nexaflow-ai-gray.vercel.app",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      const error = new Error("Origin not allowed by CORS");
      error.status = 403;
      return callback(error);
    },
  })
);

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
app.use("/api/knowledge", knowledgeRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/public/leads", publicLeadRoutes);
app.use("/api/employee-assistant", employeeWorkAssistantRoutes);
app.use("/api/projects", projectRoutes);
app.use("/api/site-visits", siteVisitRoutes);
app.use("/api/quotations", quotationRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/project-documents", projectDocumentRoutes);
app.use("/api/follow-ups", followUpRoutes);
app.use("/api/whatsapp", whatsappRoutes);

// Handle unknown routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Centralized error handler
app.use((err, req, res, next) => {
console.error("API Error:", {
  method: req.method,
  url: req.originalUrl,
  message: err.message,
  stack: process.env.NODE_ENV === "production" ? undefined : err.stack,
});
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
