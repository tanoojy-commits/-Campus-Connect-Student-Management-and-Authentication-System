const Assessment = require("../models/Assessment");
const Student = require("../models/Student");
const subjects = require("../shared/subjects.json");
const { normalizeDepartment, departmentPattern } = require("../utils/departments");
const { isValidObjectId, isValidYear } = require("../utils/validators");
const { isAcademicDate } = require("../utils/academicDate");
const { recordActivity } = require("../utils/activityLog");

const bad = (res, message) => res.status(400).json({ success: false, message });
const missing = (res) => res.status(404).json({ success: false, message: "Assessment not found." });

async function assessmentValues(body) {
  if (body) body = { ...body, assessmentName: body.assessmentName ?? body.title, assessmentDate: body.assessmentDate ?? body.date };
  if (!body || !isValidObjectId(body.studentId) || !normalizeDepartment(body.department)
    || !isValidYear(body.year) || !subjects.includes(body.subject)
    || typeof body.assessmentName !== "string" || !body.assessmentName.trim() || body.assessmentName.trim().length > 160
    || !isAcademicDate(body.assessmentDate) || typeof body.maximumMarks !== "number"
    || !Number.isFinite(body.maximumMarks) || body.maximumMarks < 1
    || typeof body.obtainedMarks !== "number" || !Number.isFinite(body.obtainedMarks)
    || body.obtainedMarks < 0 || body.obtainedMarks > body.maximumMarks
    || (body.published !== undefined && typeof body.published !== "boolean")) {
    return { error: "Provide a valid student, department, year, subject, title, date and marks." };
  }
  const department = normalizeDepartment(body.department);
  const student = await Student.findOne({
    _id: body.studentId, role: "student", department: departmentPattern(department), year: Number(body.year),
  }).select("_id");
  if (!student) return { error: "Student does not match the selected department and year." };
  return { values: {
    studentId: student._id, department, year: Number(body.year), subject: body.subject,
    assessmentName: body.assessmentName.trim(), assessmentDate: body.assessmentDate, maximumMarks: body.maximumMarks,
    obtainedMarks: body.obtainedMarks, published: body.published ?? false,
  } };
}

async function createAssessment(req, res, next) {
  try {
    const { values, error } = await assessmentValues(req.body);
    if (error) return bad(res, error);
    const data = await Assessment.create({ ...values, recordedBy: req.user.id });
    const result = await recordActivity(req, { action: "create", module: "assessments", targetId: data._id, studentId: data.studentId, current: data, description: "Assessment created." });
    return res.status(201).json({ success: true, data, ...result });
  } catch (error) { return next(error); }
}

async function listAssessments(req, res, next) {
  try {
    const filter = {};
    if (req.query.department !== undefined) {
      const department = normalizeDepartment(req.query.department);
      if (!department) return bad(res, "Invalid department.");
      filter.department = department;
    }
    if (req.query.year !== undefined) {
      if (!isValidYear(req.query.year)) return bad(res, "Invalid year.");
      filter.year = Number(req.query.year);
    }
    if (req.query.subject !== undefined) {
      if (!subjects.includes(req.query.subject)) return bad(res, "Invalid subject.");
      filter.subject = req.query.subject;
    }
    if (req.query.student !== undefined) {
      if (!isValidObjectId(req.query.student)) return bad(res, "Invalid student.");
      filter.studentId = req.query.student;
    }
    if (req.query.search !== undefined) {
      if (typeof req.query.search !== "string" || req.query.search.length > 160) return bad(res, "Invalid search.");
      const { escapeRegex } = require("../utils/validators");
      const pattern = new RegExp(escapeRegex(req.query.search.trim()), "i");
      filter.$or = [{ assessmentName: pattern }, { title: pattern }, { subject: pattern }];
    }
    const data = await Assessment.find(filter).populate("studentId", "name studentId department year").sort({ assessmentDate: -1, date: -1, createdAt: -1 });
    return res.json({ success: true, data });
  } catch (error) { return next(error); }
}

async function myAssessments(req, res, next) {
  try {
    const rows = await Assessment.find({ studentId: req.user.id, published: true }).sort({ assessmentDate: -1, date: -1 }).lean();
    const data = rows.map((row) => ({ ...row, percentage: Math.round(row.obtainedMarks / row.maximumMarks * 10000) / 100 }));
    const subjectsSummary = subjects.map((subject) => {
      const records = data.filter((row) => row.subject === subject);
      const maximumMarks = records.reduce((sum, row) => sum + row.maximumMarks, 0);
      const obtainedMarks = records.reduce((sum, row) => sum + row.obtainedMarks, 0);
      return { subject, maximumMarks, obtainedMarks, percentage: maximumMarks ? Math.round(obtainedMarks / maximumMarks * 10000) / 100 : null };
    });
    return res.json({ success: true, data, subjectsSummary });
  } catch (error) { return next(error); }
}

async function updateAssessment(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) return bad(res, "Invalid assessment ID.");
    const data = await Assessment.findById(req.params.id);
    if (!data) return missing(res);
    const previous = data.toObject();
    // Partial updates also support publishing an existing assessment.
    const changes = { ...req.body };
    if (changes.title !== undefined && changes.assessmentName === undefined) changes.assessmentName = changes.title;
    if (changes.date !== undefined && changes.assessmentDate === undefined) changes.assessmentDate = changes.date;
    const { values, error } = await assessmentValues({
      ...previous, assessmentName: previous.assessmentName || previous.title,
      assessmentDate: previous.assessmentDate || previous.date, studentId: String(previous.studentId), ...changes,
    });
    if (error) return bad(res, error);
    Object.assign(data, values);
    if (!data.recordedBy) data.recordedBy = req.user.id;
    await data.save();
    const result = await recordActivity(req, { action: !previous.published && data.published ? "publish" : "update", module: "assessments", targetId: data._id, studentId: data.studentId, previous, current: data, description: "Assessment updated." });
    return res.json({ success: true, data, ...result });
  } catch (error) { return next(error); }
}

async function deleteAssessment(req, res, next) {
  try {
    if (!isValidObjectId(req.params.id)) return bad(res, "Invalid assessment ID.");
    const data = await Assessment.findByIdAndDelete(req.params.id);
    if (!data) return missing(res);
    const result = await recordActivity(req, { action: "delete", module: "assessments", targetId: data._id, studentId: data.studentId, previous: data, description: "Assessment deleted." });
    return res.json({ success: true, ...result });
  } catch (error) { return next(error); }
}

module.exports = { createAssessment, listAssessments, myAssessments, updateAssessment, deleteAssessment };
