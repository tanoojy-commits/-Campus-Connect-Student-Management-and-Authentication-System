const bcrypt = require("bcryptjs");
const Student = require("../models/Student");
const Attendance = require("../models/Attendance");
const LeaveRequest = require("../models/LeaveRequest");
const Announcement = require("../models/Announcement");
const { academicDate } = require("../utils/academicDate");
const { recordActivity } = require("../utils/activityLog");
const { departments, normalizeDepartment, departmentPattern } = require("../utils/departments");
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
const ALLOWED_UPDATE_FIELDS = ["name", "department", "year", "phone"];
const ALLOWED_ROLES = ["student", "admin"];
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;

// Helper: pick and validate the four editable fields (name, department, year, phone)
const buildStudentUpdates = (body) => {
  const updates = pickAllowedFields(body, ALLOWED_UPDATE_FIELDS);

  if (Object.keys(updates).length === 0) {
    return {
      error:
        "No valid fields provided (allowed: name, department, year, phone)",
    };
  }

  if (updates.name !== undefined) {
    if (!isNonEmptyString(updates.name)) {
      return { error: "Name must be a non-empty string" };
    }
    updates.name = updates.name.trim();
  }

  if (updates.department !== undefined) {
    if (!isNonEmptyString(updates.department)) {
      return { error: "Department must be a non-empty string" };
    }
    updates.department = normalizeDepartment(updates.department);
    if (!updates.department) return { error: "Choose an approved department" };
  }

  if (updates.year !== undefined) {
    if (!isValidYear(updates.year)) {
      return { error: "Year must be an integer between 1 and 4" };
    }
    updates.year = Number(updates.year);
  }

  if (updates.phone !== undefined) {
    if (!isValidPhone(updates.phone)) {
      return { error: "Please provide a valid phone number" };
    }
    updates.phone = updates.phone.trim();
  }

  return { updates };
};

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

    const { updates, error: validationError } = buildStudentUpdates(
      pickAllowedFields(req.body, ["name", "phone"])
    );
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const previous = await Student.findById(req.user.id).select("-password");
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

    const logResult = await recordActivity(req, { action: "update", module: "students", targetId: updatedStudent._id,
      studentId: updatedStudent.role === "student" ? updatedStudent._id : null, previous, current: updatedStudent, description: "Profile updated." });
    return res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      data: updatedStudent,
      ...logResult,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/students/stats
 * Admin: retrieve real database-derived student statistics for the dashboard.
 */
const getDashboardStats = async (_req, res, next) => {
  try {
    const allStudents = await Student.find({ role: "student" })
      .select("name email studentId department year phone createdAt")
      .sort({ createdAt: -1 });

    const studentsByYear = { year1: 0, year2: 0, year3: 0, year4: 0 };
    const departmentMap = Object.fromEntries(departments.map(({ name }) => [name, {
      department: name, count: 0, studentsByYear: { year1: 0, year2: 0, year3: 0, year4: 0 },
    }]));
    let unrecognizedDepartmentCount = 0;
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    let registrationsThisMonth = 0;

    for (const student of allStudents) {
      if (student.createdAt >= monthStart && student.createdAt < nextMonth) {
        registrationsThisMonth += 1;
      }
      if (student.year >= 1 && student.year <= 4) {
        studentsByYear[`year${student.year}`] += 1;
      }

      const key = normalizeDepartment(student.department);
      if (!key) { unrecognizedDepartmentCount += 1; continue; }
      departmentMap[key].count += 1;
      if (student.year >= 1 && student.year <= 4) {
        departmentMap[key].studentsByYear[`year${student.year}`] += 1;
      }
    }

    const departmentCounts = Object.values(departmentMap).sort(
      (a, b) => b.count - a.count || a.department.localeCompare(b.department)
    );

    const recentStudents = allStudents.slice(0, 5);
    const today = academicDate();
    const [presentToday, absentToday, pendingLeaves, totalAnnouncements] = await Promise.all([
      Attendance.countDocuments({ date: today, status: "present" }),
      Attendance.countDocuments({ date: today, status: "absent" }),
      LeaveRequest.countDocuments({ status: "pending" }),
      Announcement.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      message: "Dashboard statistics retrieved successfully",
      data: {
        totalStudents: allStudents.length,
        totalDepartments: departments.length,
        unrecognizedDepartmentCount,
        registrationsThisMonth,
        presentToday,
        absentToday,
        pendingLeaves,
        totalAnnouncements,
        today,
        studentsByYear,
        departmentCounts,
        recentStudents,
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/students
 * Admin: create a new student account (role is always forced to "student").
 */
const createStudent = async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object",
      });
    }

    const { name, email, password, studentId, department, year, phone } =
      req.body;

    if (
      !isNonEmptyString(name) ||
      !isNonEmptyString(email) ||
      password === undefined ||
      !isNonEmptyString(studentId) ||
      !isNonEmptyString(department) ||
      year === undefined ||
      year === null ||
      year === ""
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Missing or invalid required fields: name, email, password, studentId, department, and year are required",
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    if (!isValidPassword(password)) {
      return res.status(400).json({
        success: false,
        message: "Password must be a string with at least 6 characters",
      });
    }

    if (!isValidYear(year)) {
      return res.status(400).json({
        success: false,
        message: "Year must be an integer between 1 and 4",
      });
    }

    if (phone !== undefined && !isValidPhone(phone)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid phone number",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const trimmedStudentId = studentId.trim();

    const existingStudent = await Student.findOne({
      $or: [{ email: normalizedEmail }, { studentId: trimmedStudentId }],
    });

    if (existingStudent) {
      return res.status(400).json({
        success: false,
        message: "Email or Student ID already exists",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Force new accounts created through this API to always be "student"
    const student = await Student.create({
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      studentId: trimmedStudentId,
      department: department.trim(),
      year: Number(year),
      phone: phone !== undefined ? phone.trim() : "",
      role: "student",
    });

    const studentResponse = student.toObject();
    delete studentResponse.password;
    const logResult = await recordActivity(req, { action: "create", module: "students", targetId: student._id,
      studentId: student._id, current: student, description: "Student added." });

    return res.status(201).json({
      success: true,
      message: "Student created successfully",
      data: studentResponse,
      ...logResult,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/students
 * Admin: list students with search, filtering (department, year, role), sorting, and pagination.
 */
const getAllStudents = async (req, res, next) => {
  try {
    const filter = {};

    // Optional keyword search across name, email, and studentId
    if (req.query.search !== undefined) {
      const trimmedSearch = String(req.query.search).trim();
      if (trimmedSearch !== "") {
        const searchRegex = {
          $regex: escapeRegex(trimmedSearch),
          $options: "i",
        };
        filter.$or = [
          { name: searchRegex },
          { email: searchRegex },
          { studentId: searchRegex },
        ];
      }
    }

    // Optional role filter (student or admin)
    if (req.query.role !== undefined && req.query.role !== "") {
      const roleFilter = String(req.query.role).trim().toLowerCase();
      if (!ALLOWED_ROLES.includes(roleFilter)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid role query parameter (allowed: "student", "admin")',
        });
      }
      filter.role = roleFilter;
    }

    // Case-insensitive department search (trimmed and regex-escaped)
    if (req.query.department !== undefined) {
      const trimmedDept = String(req.query.department).trim();
      if (trimmedDept !== "") {
        const pattern = departmentPattern(trimmedDept);
        if (!pattern) return res.status(400).json({ success: false, message: "Choose an approved department." });
        filter.department = pattern;
      }
    }

    // Exact academic year filter (must be integer 1 to 4)
    if (req.query.year !== undefined && req.query.year !== "") {
      if (!isValidYear(req.query.year)) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid year query parameter (must be an integer from 1 to 4)",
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

    // Return all matches by default. Explicit page or limit enables pagination.
    const all = req.query.all === "true" ||
      (req.query.page === undefined && req.query.limit === undefined);
    const page =
      !all && req.query.page !== undefined && req.query.page !== ""
        ? Number(req.query.page)
        : DEFAULT_PAGE;
    const limit =
      !all && req.query.limit !== undefined && req.query.limit !== ""
        ? Number(req.query.limit)
        : DEFAULT_LIMIT;

    if (!Number.isSafeInteger(page) || page < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid page query parameter (must be a positive integer)",
      });
    }

    if (!Number.isSafeInteger(limit) || limit < 1) {
      return res.status(400).json({
        success: false,
        message: "Invalid limit query parameter (must be a positive integer)",
      });
    }

    const totalRecords = await Student.countDocuments(filter);
    const totalPages = totalRecords === 0 ? 0 : all ? 1 : Math.ceil(totalRecords / limit);
    const query = Student.find(filter)
      .select("-password")
      .sort(sortOption);
    if (!all) {
      query.skip((page - 1) * limit).limit(limit);
    }
    const students = await query;

    return res.status(200).json({
      success: true,
      message: "Students retrieved successfully",
      data: students,
      pagination: {
        currentPage: page,
        totalPages,
        totalRecords,
        limit: all ? students.length : limit,
        hasNextPage: totalPages > 0 && page < totalPages,
        hasPreviousPage: totalPages > 0 && page > 1,
      },
    });
  } catch (error) {
    return next(error);
  }
};

// Registration numbers and MongoDB IDs share the same route parameter.
const studentIdentifier = (id) => isValidObjectId(id)
  ? { _id: id }
  : { studentId: String(id).trim() };

/**
 * GET /api/students/:id
 * Admin: retrieve a student by registration number or MongoDB ObjectId.
 */
const getStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const student = await Student.findOne(studentIdentifier(id)).select("-password");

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
 * Admin: update a student by registration number or MongoDB ObjectId.
 * Allows only: name, department, year, phone.
 * Protected fields (email, studentId, role, password) are strictly ignored.
 */
const updateStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isPlainObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object",
      });
    }

    const { updates, error: validationError } = buildStudentUpdates(req.body);
    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const filter = studentIdentifier(id);
    const previous = await Student.findOne(filter).select("-password");
    const updatedStudent = await Student.findOneAndUpdate(filter, updates, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!updatedStudent) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    const logResult = await recordActivity(req, { action: "update", module: "students", targetId: updatedStudent._id,
      studentId: updatedStudent.role === "student" ? updatedStudent._id : null, previous, current: updatedStudent, description: "Student record updated." });
    return res.status(200).json({
      success: true,
      message: "Student updated successfully",
      data: updatedStudent,
      ...logResult,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/students/:id
 * Admin: delete a student by registration number or MongoDB ObjectId.
 * Prevents deleting administrator accounts through student management APIs.
 */
const deleteStudentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const filter = studentIdentifier(id);
    const existingStudent = await Student.findOne(filter);

    if (!existingStudent) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    if (existingStudent.role === "admin") {
      return res.status(403).json({
        success: false,
        message:
          "Administrator accounts cannot be deleted through student management APIs",
      });
    }

    const studentObjectId = existingStudent._id;
    if (await Attendance.exists({ studentId: studentObjectId })) {
      return res.status(409).json({
        success: false,
        message: "This student has attendance history. The record cannot be deleted while that history is retained.",
      });
    }
    if (await LeaveRequest.exists({ studentId: studentObjectId })) {
      return res.status(409).json({
        success: false,
        message: "This student has leave history. The record cannot be deleted while that history is retained.",
      });
    }
    const deleted = await Student.findOneAndDelete({ ...filter, _id: studentObjectId });
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Student not found" });
    }
    const logResult = await recordActivity(req, { action: "delete", module: "students", targetId: studentObjectId,
      studentId: studentObjectId, previous: existingStudent, description: "Student deleted." });

    return res.status(200).json({
      success: true,
      message: "Student record deleted successfully",
      data: { id },
      ...logResult,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getProfile,
  updateProfile,
  getDashboardStats,
  createStudent,
  getAllStudents,
  getStudentById,
  updateStudentById,
  deleteStudentById,
};
