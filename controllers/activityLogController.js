const ActivityLog = require("../models/ActivityLog");
const Student = require("../models/Student");
const { isValidObjectId, escapeRegex } = require("../utils/validators");
const { isAcademicDate } = require("../utils/academicDate");

async function listActivityLogs(req, res, next) {
  try {
    const { date, action, module: moduleName, student, search } = req.query;
    const filter = {};
    if (date !== undefined) {
      if (!isAcademicDate(date)) return res.status(400).json({ success: false, message: "Invalid date." });
      filter.timestamp = { $gte: new Date(date + "T00:00:00+05:30"), $lt: new Date(new Date(date + "T00:00:00+05:30").getTime() + 86400000) };
    }
    for (const [key, value] of [["action", action], ["module", moduleName]]) {
      if (value !== undefined) {
        if (typeof value !== "string" || !value.trim() || value.length > 60) return res.status(400).json({ success: false, message: "Invalid filter." });
        const normalized = value.trim();
        filter[key] = key === "module" && normalized.toLowerCase() === "timetable"
          ? { $in: ["Timetable", "timetable"] }
          : normalized;
      }
    }
    if (student !== undefined) {
      if (!isValidObjectId(student)) return res.status(400).json({ success: false, message: "Invalid student ID." });
      filter.studentId = student;
    }
    if (search !== undefined) {
      if (typeof search !== "string" || search.length > 160) return res.status(400).json({ success: false, message: "Invalid search." });
      if (search.trim()) {
        const pattern = new RegExp(escapeRegex(search.trim()), "i");
        filter.$or = [{ description: pattern }, { action: pattern }, { module: pattern }];
        if (isValidObjectId(search.trim())) filter.$or.push({ actorId: search.trim() }, { targetId: search.trim() });
      }
    }
    const page = Number(req.query.page || 1);
    if (!Number.isInteger(page) || page < 1) return res.status(400).json({ success: false, message: "Invalid page." });
    const [data, total] = await Promise.all([
      ActivityLog.find(filter).sort({ timestamp: -1, _id: -1 }).skip((page - 1) * 50).limit(50).lean(),
      ActivityLog.countDocuments(filter),
    ]);
    const actors = await Student.find({ _id: { $in: data.map(row => row.actorId) } }).select("name").lean();
    const names = new Map(actors.map(actor => [String(actor._id), actor.name]));
    const rows = data.map(row => ({ ...row, actorName: names.get(String(row.actorId)) || null }));
    return res.json({ success: true, data: rows, pagination: { page, total, pages: Math.ceil(total / 50) } });
  } catch (error) { return next(error); }
}

module.exports = { listActivityLogs };
