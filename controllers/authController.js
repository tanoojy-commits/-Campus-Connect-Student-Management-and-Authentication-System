const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Student = require("../models/Student");

/**
 * POST /api/auth/register
 * Register a new student account.
 */
const register = async (req, res, next) => {
  try {
    // Support bulk registration when an array of student objects is sent
    if (Array.isArray(req.body)) {
      if (req.body.length === 0) {
        return res
          .status(400)
          .json({ message: "Request body array cannot be empty" });
      }

      const created = [];
      const skipped = [];

      for (const item of req.body) {
        const {
          name,
          email,
          password,
          studentId,
          department,
          year,
          phone,
          role,
        } = item || {};

        if (
          !name ||
          !email ||
          !password ||
          !studentId ||
          !department ||
          year === undefined ||
          year === null ||
          year === ""
        ) {
          skipped.push({
            email: email || null,
            studentId: studentId || null,
            reason:
              "Missing required fields: name, email, password, studentId, department, and year are required",
          });
          continue;
        }

        const normalizedEmail = String(email).toLowerCase().trim();
        const trimmedStudentId = String(studentId).trim();

        const existingStudent = await Student.findOne({
          $or: [{ email: normalizedEmail }, { studentId: trimmedStudentId }],
        });

        if (existingStudent) {
          skipped.push({
            email: normalizedEmail,
            studentId: trimmedStudentId,
            reason: "Email or Student ID already exists",
          });
          continue;
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const student = await Student.create({
          name,
          email: normalizedEmail,
          password: hashedPassword,
          studentId: trimmedStudentId,
          department,
          year,
          ...(phone !== undefined && { phone }),
          ...(role !== undefined && { role }),
        });

        const studentResponse = student.toObject();
        delete studentResponse.password;
        created.push(studentResponse);
      }

      return res.status(201).json({
        message: `Registered ${created.length} student(s)`,
        createdCount: created.length,
        skippedCount: skipped.length,
        students: created,
        skipped,
      });
    }

    const { name, email, password, studentId, department, year, phone, role } =
      req.body || {};

    if (
      !name ||
      !email ||
      !password ||
      !studentId ||
      !department ||
      year === undefined ||
      year === null ||
      year === ""
    ) {
      return res.status(400).json({
        message:
          "Missing required fields: name, email, password, studentId, department, and year are required",
      });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const trimmedStudentId = String(studentId).trim();

    const existingStudent = await Student.findOne({
      $or: [{ email: normalizedEmail }, { studentId: trimmedStudentId }],
    });

    if (existingStudent) {
      return res
        .status(400)
        .json({ message: "Email or Student ID already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const student = await Student.create({
      name,
      email: normalizedEmail,
      password: hashedPassword,
      studentId: trimmedStudentId,
      department,
      year,
      ...(phone !== undefined && { phone }),
      ...(role !== undefined && { role }),
    });

    const studentResponse = student.toObject();
    delete studentResponse.password;

    return res.status(201).json(studentResponse);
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
 * POST /api/auth/login
 * Authenticate a student/admin and return a signed JWT.
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res
        .status(400)
        .json({ message: "Email and password are required" });
    }

    const normalizedEmail = String(email).toLowerCase().trim();
    const user = await Student.findOne({ email: normalizedEmail });

    if (!user) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);

    if (!isPasswordValid) {
      return res.status(400).json({ message: "Invalid credentials" });
    }

    const token = jwt.sign(
      {
        id: user._id,
        email: user.email,
        role: user.role,
        studentId: user.studentId,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    return res.status(200).json({ token });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  register,
  login,
};
