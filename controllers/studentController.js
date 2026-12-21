const bcrypt = require("bcryptjs");
const Student = require("../models/Student");
const {
  isPlainObject,
  isNonEmptyString,
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidYear,
  isValidObjectId,
  escapeRegex,
  pickAllowedFields,
} = require("../utils/validators");

const ALLOWED_SORT_FIELDS = [
  "name",
  "email",
  "studentId",
  "department",
  "year",
  "createdAt",
];
const ALLOWED_ROLES = ["student", "admin"];
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;

/**
 * GET /api/students/profile
 * Get the authenticated user's own profile (never exposes password).
 */
const getProfile = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const student = await Student.findById(req.user.id).select("-password");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile retrieved successfully",
      data: student,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/students/profile
 * Update the authenticated user's own profile.
 * Allows only: name, department, year, phone.
 * Protected fields (role, email, studentId, password) are strictly ignored.
 */
const updateProfile = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    if (!isPlainObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object",
      });
    }

    const updates = pickAllowedFields(req.body, [
      "name",
      "department",
      "year",
      "phone",
    ]);

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message:
          "No valid profile fields provided (allowed: name, department, year, phone)",
      });
    }

    if (updates.name !== undefined) {
      if (!isNonEmptyString(updates.name)) {
        return res.status(400).json({
          success: false,
          message: "Name must be a non-empty string",
        });
      }
      updates.name = updates.name.trim();
    }

    if (updates.department !== undefined) {
      if (!isNonEmptyString(updates.department)) {
        return res.status(400).json({
          success: false,
          message: "Department must be a non-empty string",
        });
      }
      updates.department = updates.department.trim();
    }

    if (updates.year !== undefined) {
      if (!isValidYear(updates.year)) {
        return res.status(400).json({
          success: false,
          message: "Year must be an integer between 1 and 4",
        });
      }
      updates.year = Number(updates.year);
    }

    if (updates.phone !== undefined) {
      if (!isValidPhone(updates.phone)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid phone number",
        });
      }
      updates.phone = updates.phone.trim();
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      req.user.id,
      updates,
      { new: true, runValidators: true }
    ).select("-password");

    if (!updatedStudent) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: updatedStudent,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/students
 * Admin: list students with filtering (department, year), sorting, and pagination.
 */
const getAllStudents = async (req, res, next) => {
  try {
    const filter = {};

    // Case-insensitive department search (trimmed and regex-escaped)
    if (req.query.department !== undefined) {
      const trimmedDept = String(req.query.department).trim();
      if (trimmedDept !== "") {
        filter.department = {
          $regex: escapeRegex(trimmedDept),
          $options: "i",
        };
      }
    }

    // Exact academic year filter (must be integer 1 to 4)
    if (req.query.year !== undefined && req.query.year !== "") {
      if (!isValidYear(req.query.year)) {
        return res.status(400).json({
          success: false,
          message: "Invalid year query parameter (must be an integer from 1 to 4)",
        });
      }
      filter.year = Number(req.query.year);
    }

    // Sorting (e.g. ?sort=name or ?sort=-year). Defaults to newest first.
    let sortOption = { createdAt: -1 };
    if (req.query.sort !== undefined && req.query.sort !== "") {
      const rawSort = String(req.query.sort).trim();
      const isDescending = rawSort.startsWith("-");
      const fieldName = isDescending ? rawSort.slice(1) : rawSort;

      if (!ALLOWED_SORT_FIELDS.includes(fieldName)) {
        return res.status(400).json({
          success: false,
          message: `Invalid sort query parameter (allowed: ${ALLOWED_SORT_FIELDS.join(", ")})`,
        });
      }

      sortOption = { [fieldName]: isDescending ? -1 : 1 };
    }

    // Pagination with default page size and maximum limit enforcement
    const page =
      req.query.page !== undefined && req.query.page !== ""
        ? Number(req.query.page)
        : DEFAULT_PAGE;
    const limit =
      req.query.limit !== undefined && req.query.limit !== ""
        ? Number(req.query.limit)
        : DEFAULT_LIMIT;

    if (!Number.isInteger(page) || page < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid page query parameter (must be a positive integer)",
      });
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIMIT) {
      return res.status(400).json({
        success: false,
        message: `Invalid limit query parameter (must be an integer between 1 and ${MAX_LIMIT})`,
      });
    }

    const totalRecords = await Student.countDocuments(filter);
    const totalPages = totalRecords === 0 ? 0 : Math.ceil(totalRecords / limit);
    const skip = (page - 1) * limit;

    const students = await Student.find(filter)
      .select("-password")
      .sort(sortOption)
      .skip(skip)
      .limit(limit);

    return res.status(200).json({
      success: true,
      message: "Students retrieved successfully",
      data: students,
      pagination: {
        currentPage: page,
        totalPages,
        totalRecords,
        limit,
        hasNextPage: totalPages > 0 && page < totalPages,
        hasPreviousPage: totalPages > 0 && page > 1,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/students/:id
 * Admin: retrieve a single student record by MongoDB ObjectId.
 */
const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const student = await Student.findById(id).select("-password");

    if (!student) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Student retrieved successfully",
      data: student,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/students/:id
 * Admin: update a student record by MongoDB ObjectId.
 * Re-hashes password if provided and prevents demoting the last administrator.
 */
const updateStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    if (!isPlainObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object",
      });
    }

    const existingStudent = await Student.findById(id);
    if (!existingStudent) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const updates = pickAllowedFields(req.body, [
      "name",
      "email",
      "studentId",
      "department",
      "year",
      "phone",
      "role",
    ]);

    // Validate each supplied update field
    if (updates.name !== undefined) {
      if (!isNonEmptyString(updates.name)) {
        return res.status(400).json({
          success: false,
          message: "Name must be a non-empty string",
        });
      }
      updates.name = updates.name.trim();
    }

    if (updates.email !== undefined) {
      if (!isValidEmail(updates.email)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid email address",
        });
      }
      updates.email = updates.email.toLowerCase().trim();
    }

    if (updates.studentId !== undefined) {
      if (!isNonEmptyString(updates.studentId)) {
        return res.status(400).json({
          success: false,
          message: "Student ID must be a non-empty string",
        });
      }
      updates.studentId = updates.studentId.trim();
    }

    if (updates.department !== undefined) {
      if (!isNonEmptyString(updates.department)) {
        return res.status(400).json({
          success: false,
          message: "Department must be a non-empty string",
        });
      }
      updates.department = updates.department.trim();
    }

    if (updates.year !== undefined) {
      if (!isValidYear(updates.year)) {
        return res.status(400).json({
          success: false,
          message: "Year must be an integer between 1 and 4",
        });
      }
      updates.year = Number(updates.year);
    }

    if (updates.phone !== undefined) {
      if (!isValidPhone(updates.phone)) {
        return res.status(400).json({
          success: false,
          message: "Please provide a valid phone number",
        });
      }
      updates.phone = updates.phone.trim();
    }

    if (updates.role !== undefined) {
      if (!ALLOWED_ROLES.includes(updates.role)) {
        return res.status(400).json({
          success: false,
          message: 'Role must be either "student" or "admin"',
        });
      }

      // Prevent accidental demotion of the last administrator account
      if (existingStudent.role === "admin" && updates.role !== "admin") {
        const adminCount = await Student.countDocuments({ role: "admin" });
        if (adminCount <= 1) {
          return res.status(400).json({
            success: false,
            message: "Cannot demote the last administrator account",
          });
        }
      }
    }

    if (req.body.password !== undefined) {
      if (!isValidPassword(req.body.password)) {
        return res.status(400).json({
          success: false,
          message: "Password must be a string with at least 6 characters",
        });
      }
      updates.password = await bcrypt.hash(req.body.password, 10);
    }

    if (Object.keys(updates).length === 0) {
      return res.status(400).json({
        success: false,
        message: "No valid fields provided to update",
      });
    }

    // Check for duplicate email or studentId belonging to another record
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
        return res.status(400).json({
          success: false,
          message: "Email or Student ID already exists",
        });
      }
    }

    const updatedStudent = await Student.findByIdAndUpdate(id, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    return res.status(200).json({
      success: true,
      message: "Student updated successfully",
      data: updatedStudent,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/students/:id
 * Admin: delete a student record by MongoDB ObjectId.
 * Prevents deleting the last administrator account.
 */
const deleteStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    const existingStudent = await Student.findById(id);

    if (!existingStudent) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    // Prevent accidental removal of the last administrator account
    if (existingStudent.role === "admin") {
      const adminCount = await Student.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: "Cannot delete the last administrator account",
        });
      }
    }

    await Student.findByIdAndDelete(id);

    return res.status(200).json({
      success: true,
      message: "Student record deleted successfully",
      data: { id },
    });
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
