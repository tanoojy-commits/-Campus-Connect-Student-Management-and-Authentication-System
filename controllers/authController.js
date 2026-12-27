const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");
const { recordActivity } = require("../utils/activityLog");
const {
  isPlainObject,
  isNonEmptyString,
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidYear,
} = require("../utils/validators");

/**
 * POST /api/auth/register
 * Public registration for a single student account.
 * Always assigns role = "student" and ignores any role supplied in req.body.
 */
const register = async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object",
      });
    }

    const { name, email, password, studentId, department, year, phone } =
      req.body;

    // Validate required fields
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

    // Public registration always creates a student account (never accepts role from client)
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
    const logResult = await recordActivity({ user: { id: student._id, role: "student" } }, {
      action: "register", module: "students", targetId: student._id, studentId: student._id,
      current: student, description: "Student registered.",
    });

    return res.status(201).json({
      success: true,
      message: "Student registered successfully",
      data: studentResponse,
      ...logResult,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/auth/login
 * Authenticate a student or admin and return a signed JWT.
 */
const login = async (req, res, next) => {
  try {
    if (!isPlainObject(req.body)) {
      return res.status(400).json({
        success: false,
        message: "Request body must be a JSON object",
      });
    }

    const { email, password } = req.body;

    if (!isNonEmptyString(email) || typeof password !== "string" || !password) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required",
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid email address",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const user = await Student.findOne({ email: normalizedEmail });

    // Use a consistent message so attackers cannot tell whether email or password failed
    if (!user) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid credentials",
      });
    }

    if (!process.env.JWT_SECRET) {
      console.error("JWT_SECRET is not configured in environment variables");
      return res.status(500).json({
        success: false,
        message: "Internal Server Error",
      });
    }

    const jwtExpiresIn = process.env.JWT_EXPIRES_IN || "1d";

    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
      },
      process.env.JWT_SECRET,
      { expiresIn: jwtExpiresIn }
    );

    return res.status(200).json({
      success: true,
      message: "Login successful",
      data: { token },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
};
