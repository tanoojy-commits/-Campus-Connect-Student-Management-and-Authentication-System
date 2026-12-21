const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const Student = require("../models/Student");

// Helper: escape special regex characters so user search input is matched safely
const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Helper: copy only allowed fields from req.body into a new object
const pickFields = (source, fields) => {
  const result = {};
  for (const field of fields) {
    if (source[field] !== undefined) {
      result[field] = source[field];
    }
  }
  return result;
};

/**
 * GET /api/students/profile
 * Get the authenticated student's own profile.
 */
const getProfile = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.user.id)) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const student = await Student.findById(req.user.id).select("-password");

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json(student);
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/students/profile
 * Update the authenticated student's own profile (name, department, year, phone only).
 */
const updateProfile = async (req, res, next) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.user.id)) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const updates = pickFields(req.body, [
      "name",
      "department",
      "year",
      "phone",
    ]);

    const updatedStudent = await Student.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedStudent) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json(updatedStudent);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    return next(error);
  }
};

/**
 * GET /api/students
 * Admin: list all students with optional filtering (department, year), sorting, and pagination (page, limit).
 */
const getAllStudents = async (req, res, next) => {
  try {
    const filter = {};

    // Case-insensitive department filter
    if (req.query.department !== undefined && req.query.department !== "") {
      filter.department = {
        $regex: escapeRegex(String(req.query.department).trim()),
        $options: "i",
      };
    }

    // Exact numeric year filter
    if (req.query.year !== undefined && req.query.year !== "") {
      const parsedYear = Number(req.query.year);
      if (Number.isNaN(parsedYear)) {
        return res
          .status(400)
          .json({ message: "Invalid year query parameter" });
      }
      filter.year = parsedYear;
    }

    // Optional sorting (e.g. ?sort=name or ?sort=-year). Defaults to newest first.
    const allowedSortFields = ["name", "email", "studentId", "department", "year", "createdAt"];
    let sortOption = { createdAt: -1 };

    if (req.query.sort !== undefined && req.query.sort !== "") {
      const rawSort = String(req.query.sort).trim();
      const isDescending = rawSort.startsWith("-");
      const fieldName = isDescending ? rawSort.slice(1) : rawSort;

      if (!allowedSortFields.includes(fieldName)) {
        return res
          .status(400)
          .json({ message: "Invalid sort query parameter" });
      }

      sortOption = { [fieldName]: isDescending ? -1 : 1 };
    }

    // Start query without exposing passwords
    let query = Student.find(filter).select("-password").sort(sortOption);

    // Optional pagination (e.g. ?page=1&limit=5)
    if (req.query.page !== undefined || req.query.limit !== undefined) {
      const page = req.query.page !== undefined ? Number(req.query.page) : 1;
      const limit = req.query.limit !== undefined ? Number(req.query.limit) : 10;

      if (
        !Number.isInteger(page) ||
        page < 1 ||
        !Number.isInteger(limit) ||
        limit < 1
      ) {
        return res.status(400).json({
          message: "Invalid pagination parameters: page and limit must be positive integers",
        });
      }

      const skip = (page - 1) * limit;
      query = query.skip(skip).limit(limit);
    }

    const students = await query;
    return res.status(200).json(students);
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/students/:id
 * Admin: retrieve a single student record by ID.
 */
const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const student = await Student.findById(id).select("-password");

    if (!student) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res.status(200).json(student);
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/students/:id
 * Admin: update any student record by ID.
 */
const updateStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const existingStudent = await Student.findById(id);
    if (!existingStudent) {
      return res.status(404).json({ message: "Student not found" });
    }

    const updates = pickFields(req.body, [
      "name",
      "email",
      "studentId",
      "department",
      "year",
      "phone",
      "role",
    ]);

    if (updates.email !== undefined) {
      updates.email = String(updates.email).toLowerCase().trim();
    }
    if (updates.studentId !== undefined) {
      updates.studentId = String(updates.studentId).trim();
    }

    const duplicateChecks = [];
    if (updates.email !== undefined) {
      duplicateChecks.push({ email: updates.email });
    }
    if (updates.studentId !== undefined) {
      duplicateChecks.push({ studentId: updates.studentId });
    }

    if (duplicateChecks.length > 0) {
      const duplicate = await Student.findOne({
        _id: { $ne: id },
        $or: duplicateChecks,
      });
      if (duplicate) {
        return res
          .status(400)
          .json({ message: "Email or Student ID already exists" });
      }
    }

    if (typeof req.body.password === "string" && req.body.password.length > 0) {
      updates.password = await bcrypt.hash(req.body.password, 10);
    }

    const updatedStudent = await Student.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    return res.status(200).json(updatedStudent);
  } catch (error) {
    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Email or Student ID already exists" });
    }
    return next(error);
  }
};

/**
 * DELETE /api/students/:id
 * Admin: delete a student record by ID.
 */
const deleteStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ message: "Invalid student ID" });
    }

    const deletedStudent = await Student.findByIdAndDelete(id);

    if (!deletedStudent) {
      return res.status(404).json({ message: "Student not found" });
    }

    return res
      .status(200)
      .json({ message: "Student record deleted successfully" });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getAllStudents,
  getStudentById,
  updateStudentById,
  deleteStudentById,
};
