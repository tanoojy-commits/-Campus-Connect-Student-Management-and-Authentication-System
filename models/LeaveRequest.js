const mongoose = require("mongoose");
const { isAcademicDate } = require("../utils/academicDate");

const leaveRequestSchema = new mongoose.Schema({
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  leaveType: { type: String, enum: ["Medical", "Personal", "Family", "Other"], required: true },
  fromDate: { type: String, required: true, validate: isAcademicDate },
  toDate: {
    type: String, required: true,
    validate: {
      validator(value) { return isAcademicDate(value) && (!this.fromDate || value >= this.fromDate); },
      message: "End date must be a valid date on or after the start date",
    },
  },
  reason: { type: String, required: true, trim: true, maxlength: 2000 },
  status: { type: String, enum: ["pending", "approved", "rejected", "cancelled"], default: "pending", required: true },
  adminRemarks: { type: String, trim: true, maxlength: 2000, default: "" },
  reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Student", default: null },
}, { timestamps: true });

leaveRequestSchema.index({ studentId: 1, fromDate: 1, toDate: 1 });
module.exports = mongoose.model("LeaveRequest", leaveRequestSchema);
