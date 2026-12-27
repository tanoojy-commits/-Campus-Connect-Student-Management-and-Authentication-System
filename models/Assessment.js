const mongoose = require("mongoose");
const subjects = require("../shared/subjects.json");
const { departments } = require("../utils/departments");
const { isAcademicDate } = require("../utils/academicDate");

const assessmentSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  department: { type: String, enum: departments.map((item) => item.name), required: true },
  year: { type: Number, enum: [1, 2, 3, 4], required: true },
  subject: { type: String, enum: subjects, required: true },
  assessmentName: { type: String, trim: true, maxlength: 160, required: true },
  assessmentDate: { type: String, validate: isAcademicDate, required: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  // Retain older field values for existing records until they are edited.
  title: { type: String, trim: true, maxlength: 160 },
  date: { type: String, validate: value => !value || isAcademicDate(value) },
  maximumMarks: { type: Number, min: 1, required: true },
  obtainedMarks: { type: Number, min: 0, required: true },
  published: { type: Boolean, default: false },
}, { timestamps: true });

assessmentSchema.pre("validate", function () {
  if (this.obtainedMarks > this.maximumMarks) this.invalidate("obtainedMarks", "Marks exceed maximum marks.");
});

module.exports = mongoose.model("Assessment", assessmentSchema);
