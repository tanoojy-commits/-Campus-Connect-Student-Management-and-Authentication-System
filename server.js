require("dotenv").config();

const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const authRoutes = require("./routes/authRoutes");
const studentRoutes = require("./routes/studentRoutes");

const app = express();
const PORT = process.env.PORT || 3000;

// Core middleware
app.use(cors());
app.use(express.json());

// Health check endpoint
app.get("/api/health", (_req, res) => {
  return res.status(200).json({
    status: "OK",
    message: "CampusConnect API is running",
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/students", studentRoutes);

// 404 route handler
app.use((_req, res) => {
  return res.status(404).json({ message: "Route not found" });
});

// Centralized error-handling middleware
app.use((err, _req, res, _next) => {
  console.error("Unhandled server error:", err);

  if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
    return res.status(400).json({ message: "Invalid JSON payload" });
  }

  const statusCode = err.statusCode || err.status || 500;
  return res.status(statusCode).json({
    message: err.message || "Internal Server Error",
  });
});

// Connect to MongoDB Atlas and start HTTP server when executed directly
if (require.main === module) {
  const mongoUrl = process.env.MONGODB_URL;

  if (!mongoUrl) {
    console.warn("MONGODB_URL is not set in environment variables.");
  } else {
    mongoose
      .connect(mongoUrl)
      .then(() => {
        console.log("Connected to MongoDB Atlas");
      })
      .catch((error) => {
        console.error("MongoDB connection error:", error.message);
      });
  }

  app.listen(PORT, () => {
    console.log(`CampusConnect server running on port ${PORT}`);
  });
}

module.exports = app;
