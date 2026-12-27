const Timetable = require("../models/Timetable");
const { students: StudentProfile } = require("../database/collectionModels");
const { normalizeDepartment } = require("../utils/departments");
const { isValidObjectId, isValidYear, isPlainObject } = require("../utils/validators");
const { recordActivity } = require("../utils/activityLog");

const bad = (res, message) => res.status(400).json({ success: false, message });
const missing = (res) => res.status(404).json({ success: false, message: "Timetable entry not found." });
const fields = ["department", "year", "day", "subject", "facultyName", "startTime", "endTime", "roomNumber"];

function valuesFrom(body, previous = {}) {
  if (!isPlainObject(body)) return { error: "Provide a timetable object." };
  const values = {};
  for (const field of fields) values[field] = body[field] === undefined ? previous[field] : body[field];
  values.department = normalizeDepartment(values.department);
  if (!values.department || !isValidYear(values.year) || !Timetable.days.includes(values.day)) {
    return { error: "Choose a valid department, year and day." };
  }
  values.year = Number(values.year);
  for (const [field, max] of [["subject", 160], ["facultyName", 120], ["roomNumber", 80]]) {
    if (typeof values[field] !== "string" || !values[field].trim() || values[field].trim().length > max) {
      return { error: "Provide a valid " + field + "." };
    }
    values[field] = values[field].trim();
  }
  const start = Timetable.minutes(values.startTime);
  const end = Timetable.minutes(values.endTime);
  if (start === null || end === null || start >= end) return { error: "Use HH:mm times with start before end." };
  return { values };
}

async function overlaps(values, id) {
  return Timetable.exists({
    department: values.department, year: values.year, day: values.day,
    startTime: { $lt: values.endTime }, endTime: { $gt: values.startTime },
    ...(id ? { _id: { $ne: id } } : {}),
  });
}

function conflict(res) {
  return res.status(409).json({ success: false, message: "This class overlaps another class for the same department, year and day." });
}

async function createTimetable(req, res, next) {
  try {
    const { values, error } = valuesFrom(req.body);
    if (error) return bad(res, error);
    if (await overlaps(values)) return conflict(res);
    const data = await Timetable.create({ ...values, createdBy: req.user.id });
    const result = await recordActivity(req, { action: "create", module: "timetable", targetId: data._id,
      current: data, description: "Timetable class added." });
    return res.status(201).json({ success: true, data, ...result });
  } catch (error) {
    if (error.code === 11000) return conflict(res);
    return next(error);
  }
}

async function listTimetables(req, res, next) {
  try {
    const filter = {};
    if (req.query.department !== undefined) {
      filter.department = normalizeDepartment(req.query.department);
      if (!filter.department) return bad(res, "Invalid department.");
    }
    if (req.query.year !== undefined) {
      if (!isValidYear(req.query.year)) return bad(res, "Invalid year.");
      filter.year = Number(req.query.year);
    }
    if (req.query.day !== undefined) {
      if (!Timetable.days.includes(req.query.day)) return bad(res, "Invalid day.");
      filter.day = req.query.day;
    }
    const rows = await Timetable.find(filter).sort({ startTime: 1 });
    return res.json({ success: true, data: rows });
  } catch (error) { return next(error); }
}

async function myTimetable(req, res, next) {
  try {
    const student = await StudentProfile.findOne({ userId: req.user.id }).select("department year");
    if (!student) return res.status(404).json({ success: false, message: "Student profile not found." });
    const data = await Timetable.find({ department: student.department, year: student.year }).sort({ startTime: 1 });
    return res.json({ success: true, data, department: student.department, year: student.year });
  } catch (error) { return next(error); }
}

async function updateTimetable(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) return bad(res, "Invalid timetable ID.");
    const data = await Timetable.findById(req.params.id);
    if (!data) return missing(res);
    const { values, error } = valuesFrom(req.body, data);
    if (error) return bad(res, error);
    if (await overlaps(values, data._id)) return conflict(res);
    const previous = data.toObject();
    data.set(values);
    await data.save();
    const result = await recordActivity(req, { action: "update", module: "timetable", targetId: data._id,
      previous, current: data, description: "Timetable class updated." });
    return res.json({ success: true, data, ...result });
  } catch (error) {
    if (error.code === 11000) return conflict(res);
    return next(error);
  }
}

async function deleteTimetable(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) return bad(res, "Invalid timetable ID.");
    const data = await Timetable.findByIdAndDelete(req.params.id);
    if (!data) return missing(res);
    const result = await recordActivity(req, { action: "delete", module: "timetable", targetId: data._id,
      previous: data, description: "Timetable class deleted." });
    return res.json({ success: true, ...result });
  } catch (error) { return next(error); }
}

module.exports = { createTimetable, listTimetables, myTimetable, updateTimetable, deleteTimetable };
