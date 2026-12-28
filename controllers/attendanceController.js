const { isValidObjectId } = require("mongoose");
const Attendance = require("../models/Attendance");
const Student = require("../models/Student");
const { academicDate, isAcademicDate } = require("../utils/academicDate");
const { departmentPattern } = require("../utils/departments");
const { recordActivity } = require("../utils/activityLog");

const bad = (res, message) => res.status(400).json({ success: false, message });
const summary = (records) => {
  const present = records.filter((record) => record.status === "present").length;
  const absent = records.length - present;
  return { total: records.length, present, absent, percentage: records.length ? Math.round(present / records.length * 1000) / 10 : null };
};

const createAttendance = async (req, res, next) => {
  try {
    const { date, records } = req.body || {};
    if (!isAcademicDate(date) || !Array.isArray(records) || !records.length || records.length > 1000) {
      return bad(res, "Provide a valid date and 1 to 1000 selected records.");
    }
    if (records.some((record) => !record || !isValidObjectId(record.studentId) || !["present", "absent"].includes(record.status))) {
      return bad(res, "Each record needs a student ID and a present or absent status.");
    }
    const ids = records.map((record) => String(record.studentId));
    if (new Set(ids).size !== ids.length) return bad(res, "A student appears more than once.");
    const count = await Student.countDocuments({ _id: { $in: ids }, role: "student" });
    if (count !== ids.length) return bad(res, "One or more students were not found.");
    const existing = await Attendance.exists({ studentId: { $in: ids }, date });
    if (existing) return res.status(409).json({ success: false, message: "Attendance already exists for a selected student. Refresh and correct the existing record." });
    const data = [];
    let warning;
    for (const { studentId, status } of records) {
      let entry;
      try {
        entry = await Attendance.create({ studentId, status, date, markedBy: req.user.id });
      } catch (error) {
        if (data.length) return res.status(error.code === 11000 ? 409 : 500).json({
          success: false, message: `Saved ${data.length} attendance records before an error. Refresh before retrying.`,
          savedCount: data.length, ...(warning ? { warning } : {}),
        });
        throw error;
      }
      data.push(entry);
      const result = await recordActivity(req, { action: "create", module: "attendance", targetId: entry._id,
        studentId, current: entry, description: "Attendance marked." });
      warning = result.warning || warning;
    }
    return res.status(201).json({ success: true, data, ...(warning ? { warning } : {}) });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ success: false, message: "Attendance already exists. Refresh the records." });
    return next(error);
  }
};

const listAttendance = async (req, res, next) => {
  try {
    const { date, department, year, student } = req.query;
    const filter = {};
    if (date !== undefined) {
      if (!isAcademicDate(date)) return bad(res, "Invalid academic date.");
      filter.date = date;
    }
    if (student !== undefined) {
      if (!isValidObjectId(student)) return bad(res, "Invalid student ID.");
      filter.studentId = student;
    }
    if (department !== undefined || year !== undefined) {
      if (department !== undefined && !departmentPattern(department)) return bad(res, "Invalid department.");
      if (year !== undefined && !["1", "2", "3", "4"].includes(year)) return bad(res, "Invalid academic year.");
      const students = await Student.find({
        role: "student",
        ...(department ? { department: departmentPattern(department) } : {}),
        ...(year ? { year: Number(year) } : {}),
        ...(student ? { _id: student } : {}),
      }).select("_id");
      filter.studentId = { $in: students.map((item) => item._id) };
    }
    const data = await Attendance.find(filter).populate("studentId", "name studentId department year").sort({ date: -1 });
    return res.json({ success: true, data });
  } catch (error) { return next(error); }
};

const updateAttendance = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id) || !["present", "absent"].includes(req.body?.status)) return bad(res, "Invalid attendance ID or status.");
    const previous = await Attendance.findById(req.params.id);
    const data = await Attendance.findByIdAndUpdate(req.params.id, {
      status: req.body.status, markedBy: req.user.id,
    }, { new: true, runValidators: true });
    if (!data) return res.status(404).json({ success: false, message: "Attendance record not found." });
    const result = await recordActivity(req, { action: "update", module: "attendance", targetId: data._id,
      studentId: data.studentId, previous, current: data, description: "Attendance corrected." });
    return res.json({ success: true, data, ...result });
  } catch (error) { return next(error); }
};

const myAttendance = async (req, res, next) => {
  try {
    const { month } = req.query;
    const filter = { studentId: req.user.id };
    if (month !== undefined) {
      if (typeof month !== "string" || !/^\d{4}-(0[1-9]|1[0-2])$/.test(month)) return bad(res, "Invalid month.");
      filter.date = { $gte: `${month}-01`, $lte: `${month}-31` };
    }
    const data = await Attendance.find(filter).sort({ date: -1 });
    return res.json({ success: true, data, summary: summary(data), today: academicDate() });
  } catch (error) { return next(error); }
};

const mySummary = async (req, res, next) => {
  try {
    const records = await Attendance.find({ studentId: req.user.id });
    return res.json({ success: true, data: summary(records) });
  } catch (error) { return next(error); }
};

const studentAttendance = async (req, res, next) => {
  try {
    const id = req.params.id;
    const identifier = isValidObjectId(id) ? { _id: id } : { studentId: String(id).trim() };
    const student = await Student.findOne({ ...identifier, role: "student" }).select("name studentId");
    if (!student) return res.status(404).json({ success: false, message: "Student not found." });
    const data = await Attendance.find({ studentId: student._id }).sort({ date: -1 });
    return res.json({ success: true, data, student, summary: summary(data) });
  } catch (error) { return next(error); }
};

module.exports = { createAttendance, listAttendance, updateAttendance, myAttendance, mySummary, studentAttendance };
