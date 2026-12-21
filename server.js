require("dotenv").config();

const express = require("express");
const cors = require("cors");

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");
const errorHandler = require("./middlewares/errorHandler");

const app = express();
const PORT = process.env.PORT || 3000;

// Core middleware
app.use(cors());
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

// 404 route handler for unknown endpoints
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
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`CampusConnect server running on port ${PORT}`);
    });

    // Handle server startup errors (such as port already in use)
    server.on("error", (error) => {
      console.error("Server startup error:", error.message);
      process.exit(1);
    });
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
};

// Only connect and listen when run directly (keeps tests able to import app cleanly)
if (require.main === module) {
  startServer();
}

module.exports = app;
