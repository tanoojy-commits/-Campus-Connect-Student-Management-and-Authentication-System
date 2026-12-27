require("dotenv").config();

const path = require("path");
const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const attendanceRoutes = require("./routes/attendanceRoutes");
const announcementRoutes = require("./routes/announcementRoutes");
const leaveRoutes = require("./routes/leaveRoutes");
const activityLogRoutes = require("./routes/activityLogRoutes");
const timetableRoutes = require("./routes/timetableRoutes");
const Timetable = require("./models/Timetable");
const errorHandler = require("./middlewares/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// Allow configured frontend origins during local development (e.g. Vite on localhost:5173)
const allowedOrigins = (process.env.FRONTEND_URL || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin, Postman, and curl requests that omit Origin
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsError = new Error("Not allowed by CORS");
      corsError.statusCode = 403;
      return callback(corsError);
    },
    credentials: true,
  })
);

app.use(express.json());

// Health check endpoint
app.get("/api/health", (_req, res) => {
  return res.status(200).json({
    success: true,
    message: "CampusConnect API is running",
    data: { status: "OK" },
  });
});

// Modular API routes
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/attendance", attendanceRoutes);
app.use("/api/announcements", announcementRoutes);
app.use("/api/leaves", leaveRoutes);
app.use("/api/activity-logs", activityLogRoutes);
app.use("/api/timetables", timetableRoutes);

// 404 handler for unknown API routes (keeps API errors strictly JSON)
app.use("/api", (_req, res) => {
  return res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Serve React production build from frontend/dist (for Render single-service deployment)
const frontendDistPath = path.join(__dirname, "frontend", "dist");
const frontendIndexPath = path.join(frontendDistPath, "index.html");

app.use(express.static(frontendDistPath));

// SPA fallback so React Router paths work after browser refresh
app.use((req, res, next) => {
  if (req.method !== "GET" || req.path.startsWith("/api")) {
    return next();
  }
  return res.sendFile(frontendIndexPath, (err) => {
    if (err) {
      return next();
    }
  });
});

// Fallback 404 handler if frontend build is not present
app.use((_req, res) => {
  return res.status(404).json({
    success: false,
    message: "Route not found",
  });
});

// Centralized error-handling middleware
app.use(errorHandler);

// Connect to MongoDB Atlas FIRST, then start the HTTP server
const startServer = async () => {
  try {
    // The existing HTTP controllers still use the former combined student
    // document. Do not write that format into the new collections.
    throw new Error("The HTTP controllers have not yet been converted to the new collection schemas.");
    await connectDB();
    await Timetable.createCollection();
    await Timetable.createIndexes();

    const server = app.listen(PORT, () => {
      console.log(`CampusConnect server running on port ${PORT}`);
    });

    server.on("error", (error) => {
      console.error("Server startup error:", error.message);
      process.exit(1);
    });
  } catch (error) {
    console.error("Startup failed:", error.message);
    process.exit(1);
  }
};

// Only connect and listen when run directly (keeps tests able to import app cleanly)
if (require.main === module) {
  startServer();
}

module.exports = app;
