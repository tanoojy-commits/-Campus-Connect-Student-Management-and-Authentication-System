const express = require("express");
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeAdmin = require("../middlewares/authorizeAdmin");
const {
  getProfile,
  updateProfile,
  getDashboardStats,
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudentById,
  deleteStudentById,
} = require("../controllers/studentController");

const router = express.Router();

// Student self-service profile routes (must come before /:id)
router.get("/profile", authenticateToken, getProfile);
router.put("/profile", authenticateToken, updateProfile);

// Admin dashboard statistics (must come before /:id)
router.get("/stats", authenticateToken, authorizeAdmin, getDashboardStats);

// Admin student management routes
router.post("/", authenticateToken, authorizeAdmin, createStudent);
router.get("/", authenticateToken, authorizeAdmin, getAllStudents);
router.get("/:id", authenticateToken, authorizeAdmin, getStudentById);
router.put("/:id", authenticateToken, authorizeAdmin, updateStudentById);
router.delete("/:id", authenticateToken, authorizeAdmin, deleteStudentById);

module.exports = router;
