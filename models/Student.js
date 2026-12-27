const mongoose = require("mongoose");
const { normalizeDepartment } = require("../utils/departments");

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    studentId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    department: {
      type: String,
      required: true,
      trim: true,
      set: (value) => normalizeDepartment(value) || value,
      validate: {
        validator(value) {
          return this.role === "admin" || Boolean(normalizeDepartment(value));
        },
        message: "Choose an approved department",
      },
    },
    year: {
      type: Number,
      required: true,
      min: 1,
      max: 4,
    },
    phone: {
      type: String,
      default: "",
    },
    role: {
      type: String,
      enum: ["student", "admin"],
      default: "student",
    },
  },
  { timestamps: true }
);

// Ensure password is never exposed when serializing a Student document to JSON
studentSchema.set("toJSON", {
  transform: (_doc, ret) => {
    delete ret.password;
    return ret;
  },
});

module.exports = mongoose.model("Student", studentSchema);
