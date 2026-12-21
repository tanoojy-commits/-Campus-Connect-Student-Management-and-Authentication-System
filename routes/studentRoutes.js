const express = require("express");
const authenticateToken = require("../middlewares/authenticateToken");
const authorizeAdmin = require("../middlewares/authorizeAdmin");
const {
  getProfile,
  updateProfile,
  getAllStudents,
  getStudentById,
  updateStudentById,
  deleteStudentById,
} = require("../controllers/studentController");

const router = express.Router();

// Student self-service profile routes (must come before /:id)
router.get("/profile", authenticateToken, getProfile);
router.put("/profile", authenticateToken, updateProfile);

// Admin student management routes
router.get("/", authenticateToken, authorizeAdmin, getAllStudents);
router.get("/:id", authenticateToken, authorizeAdmin, getStudentById);
router.put("/:id", authenticateToken, authorizeAdmin, updateStudentById);
router.delete("/:id", authenticateToken, authorizeAdmin, deleteStudentById);

module.exports = router;
