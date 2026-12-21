require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDB = require("../config/db");
const Student = require("../models/Student");
const {
  isNonEmptyString,
  isValidEmail,
  isValidPassword,
  isValidPhone,
  isValidYear,
} = require("../utils/validators");

/**
 * One-time setup script to create the initial administrator account securely.
 * Reads all admin credentials from environment variables instead of exposing
 * a public admin registration endpoint.
 *
 * Required environment variables:
 *   MONGODB_URL
 *   ADMIN_EMAIL
 *   ADMIN_PASSWORD (at least 6 characters)
 *   ADMIN_STUDENT_ID
 *
 * Optional environment variables:
 *   ADMIN_NAME       (default: "CampusConnect Admin")
 *   ADMIN_DEPARTMENT (default: "Administration")
 *   ADMIN_YEAR       (default: 4)
 *   ADMIN_PHONE      (default: "")
 */
const createAdmin = async () => {
  const adminEmail = process.env.ADMIN_EMAIL;
  const adminPassword = process.env.ADMIN_PASSWORD;
  const adminStudentId = process.env.ADMIN_STUDENT_ID;

  const adminName = process.env.ADMIN_NAME || "CampusConnect Admin";
  const adminDepartment = process.env.ADMIN_DEPARTMENT || "Administration";
  const adminYear =
    process.env.ADMIN_YEAR !== undefined ? process.env.ADMIN_YEAR : 4;
  const adminPhone = process.env.ADMIN_PHONE || "";

  if (!isNonEmptyString(adminEmail) || !adminPassword || !isNonEmptyString(adminStudentId)) {
    console.error(
      "Error: Please set ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_STUDENT_ID environment variables."
    );
    process.exit(1);
  }

  if (!isValidEmail(adminEmail)) {
    console.error("Error: ADMIN_EMAIL must be a valid email address.");
    process.exit(1);
  }

  if (!isValidPassword(adminPassword)) {
    console.error("Error: ADMIN_PASSWORD must be at least 6 characters long.");
    process.exit(1);
  }

  if (!isValidYear(adminYear)) {
    console.error("Error: ADMIN_YEAR must be an integer between 1 and 4.");
    process.exit(1);
  }

  if (!isValidPhone(adminPhone)) {
    console.error("Error: ADMIN_PHONE must be a valid phone number.");
    process.exit(1);
  }

  try {
    await connectDB();

    const normalizedEmail = adminEmail.toLowerCase().trim();
    const trimmedStudentId = adminStudentId.trim();

    // Prevent accidental duplicate admin creation
    const existingAccount = await Student.findOne({
      $or: [{ email: normalizedEmail }, { studentId: trimmedStudentId }],
    });

    if (existingAccount) {
      console.log(
        `Account already exists for email "${existingAccount.email}" or studentId "${existingAccount.studentId}" (role: ${existingAccount.role}). No changes made.`
      );
      return;
    }

    const hashedPassword = await bcrypt.hash(adminPassword, 10);

    const admin = await Student.create({
      name: adminName.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      studentId: trimmedStudentId,
      department: adminDepartment.trim(),
      year: Number(adminYear),
      phone: adminPhone.trim(),
      role: "admin",
    });

    console.log("Admin account created successfully:");
    console.log(`  ID:        ${admin._id}`);
    console.log(`  Name:      ${admin.name}`);
    console.log(`  Email:     ${admin.email}`);
    console.log(`  StudentId: ${admin.studentId}`);
    console.log(`  Role:      ${admin.role}`);
  } catch (error) {
    console.error("Failed to create admin account:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  }
};

createAdmin();
