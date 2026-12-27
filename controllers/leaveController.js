const { isValidObjectId } = require("mongoose");
const LeaveRequest = require("../models/LeaveRequest");
const Student = require("../models/Student");
const { isAcademicDate } = require("../utils/academicDate");
const { departmentPattern } = require("../utils/departments");
const { recordActivity } = require("../utils/activityLog");

const bad = (res, message) => res.status(400).json({ success: false, message });
const studentFields = "name studentId department year";

const applyForLeave = async (req, res, next) => {
  try {
    const { leaveType, fromDate, toDate, reason } = req.body || {};
    if (!["Medical", "Personal", "Family", "Other"].includes(leaveType)
      || !isAcademicDate(fromDate) || !isAcademicDate(toDate) || fromDate > toDate
      || typeof reason !== "string" || !reason.trim() || reason.trim().length > 2000) {
      return bad(res, "Provide a leave type, valid date range and reason (up to 2000 characters).");
    }
    const student = await Student.findOne({ _id: req.user.id, role: "student" }).select("_id");
    if (!student) return res.status(404).json({ success: false, message: "Student record not found." });
    const overlap = await LeaveRequest.exists({
      studentId: student._id, status: { $in: ["pending", "approved"] },
      fromDate: { $lte: toDate }, toDate: { $gte: fromDate },
    });
    if (overlap) return res.status(409).json({ success: false, message: "These dates overlap a pending or approved request." });
    const data = await LeaveRequest.create({ studentId: student._id, leaveType, fromDate, toDate, reason: reason.trim(), status: "pending" });
    const result = await recordActivity(req, { action: "submit", module: "leaves", targetId: data._id,
      studentId: student._id, current: data, description: "Leave request submitted." });
    return res.status(201).json({ success: true, data, ...result });
  } catch (error) { return next(error); }
};

const myLeaves = async (req, res, next) => {
  try {
    const data = await LeaveRequest.find({ studentId: req.user.id }).sort({ createdAt: -1 });
    return res.json({ success: true, data });
  } catch (error) { return next(error); }
};

const cancelLeave = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) return bad(res, "Invalid leave request ID.");
    const previous = await LeaveRequest.findOne({ _id: req.params.id, studentId: req.user.id, status: "pending" });
    const data = await LeaveRequest.findOneAndUpdate(
      { _id: req.params.id, studentId: req.user.id, status: "pending" },
      { status: "cancelled" }, { new: true, runValidators: true }
    );
    if (!data) return res.status(404).json({ success: false, message: "Pending request not found." });
    const result = await recordActivity(req, { action: "cancel", module: "leaves", targetId: data._id,
      studentId: data.studentId, previous, current: data, description: "Leave request cancelled." });
    return res.json({ success: true, data, ...result });
  } catch (error) { return next(error); }
};

const listLeaves = async (req, res, next) => {
  try {
    const { department, year, status } = req.query;
    const filter = {};
    if (status !== undefined) {
      if (!["pending", "approved", "rejected", "cancelled"].includes(status)) return bad(res, "Invalid status.");
      filter.status = status;
    }
    if (department !== undefined || year !== undefined) {
      if (department !== undefined && !departmentPattern(department)) return bad(res, "Invalid department.");
      if (year !== undefined && !["1", "2", "3", "4"].includes(year)) return bad(res, "Invalid academic year.");
      const students = await Student.find({
        role: "student",
        ...(department ? { department: departmentPattern(department) } : {}),
        ...(year ? { year: Number(year) } : {}),
      }).select("_id");
      filter.studentId = { $in: students.map((student) => student._id) };
    }
    const data = await LeaveRequest.find(filter).populate("studentId", studentFields).sort({ createdAt: -1 });
    return res.json({ success: true, data });
  } catch (error) { return next(error); }
};

const reviewLeave = async (req, res, next) => {
  try {
    const { status, adminRemarks = "" } = req.body || {};
    if (!isValidObjectId(req.params.id) || !["approved", "rejected"].includes(status)
      || typeof adminRemarks !== "string" || adminRemarks.trim().length > 2000) {
      return bad(res, "Provide a valid decision and remarks of up to 2000 characters.");
    }
    const previous = await LeaveRequest.findOne({ _id: req.params.id, status: "pending" });
    const data = await LeaveRequest.findOneAndUpdate(
      { _id: req.params.id, status: "pending" },
      { status, adminRemarks: adminRemarks.trim(), reviewedBy: req.user.id },
      { new: true, runValidators: true }
    ).populate("studentId", studentFields);
    if (!data) return res.status(404).json({ success: false, message: "Pending request not found." });
    const result = await recordActivity(req, { action: status === "approved" ? "approve" : "reject", module: "leaves",
      targetId: data._id, studentId: data.studentId?._id, previous, current: data, description: "Leave request reviewed." });
    return res.json({ success: true, data, ...result });
  } catch (error) { return next(error); }
};

module.exports = { applyForLeave, myLeaves, cancelLeave, listLeaves, reviewLeave };
