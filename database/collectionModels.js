const mongoose = require("mongoose");
const { departments } = require("../utils/departments");
const { isAcademicDate } = require("../utils/academicDate");

const schema = (fields) => new mongoose.Schema(fields, { timestamps: true, autoCreate: false, autoIndex: false });
const reference = (model, required = true) => ({ type: mongoose.Schema.Types.ObjectId, ref: model, required });
const date = () => ({ type: String, required: true, validate: isAcademicDate });

const userSchema = schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  password: { type: String, required: true },
  role: { type: String, enum: ["student", "admin"], required: true },
});

const studentSchema = schema({
  userId: { ...reference("AccountRecord"), unique: true },
  studentId: { type: String, required: true, trim: true, unique: true },
  department: { type: String, enum: departments.map(d => d.name), required: true },
  year: { type: Number, enum: [1, 2, 3, 4], required: true },
  phone: { type: String, trim: true, default: "" },
});

const attendanceSchema = schema({
  studentId: reference("StudentProfile"),
  date: date(),
  status: { type: String, enum: ["present", "absent"], required: true },
  markedBy: reference("AccountRecord"),
});
attendanceSchema.index({ studentId: 1, date: 1 }, { unique: true });

const leaveSchema = schema({
  studentId: reference("StudentProfile"),
  fromDate: date(),
  toDate: { ...date(), validate: { validator(value) { return isAcademicDate(value) && value >= this.fromDate; }, message: "End date must follow start date." } },
  reason: { type: String, required: true, trim: true, maxlength: 2000 },
  status: { type: String, enum: ["pending", "approved", "rejected", "cancelled"], default: "pending", required: true },
  reviewedBy: { ...reference("AccountRecord", false), default: null },
});

const announcementSchema = schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  message: { type: String, required: true, trim: true, maxlength: 5000 },
  createdBy: reference("AccountRecord"),
});

const activitySchema = schema({
  actorId: reference("AccountRecord"),
  actorRole: { type: String, enum: ["student", "admin"], required: true },
  action: { type: String, required: true },
  module: { type: String, required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  previousValue: { type: mongoose.Schema.Types.Mixed, default: null },
  newValue: { type: mongoose.Schema.Types.Mixed, default: null },
  description: { type: String, required: true },
});

module.exports = {
  users: mongoose.model("AccountRecord", userSchema, "users"),
  students: mongoose.model("StudentProfile", studentSchema, "students"),
  attendances: mongoose.model("AttendanceRecord", attendanceSchema, "attendances"),
  leaves: mongoose.model("LeaveRecord", leaveSchema, "leaves"),
  announcements: mongoose.model("AnnouncementRecord", announcementSchema, "announcements"),
  activitylogs: mongoose.model("ActivityRecord", activitySchema, "activitylogs"),
};
