const ActivityLog = require("../models/ActivityLog");

// Only explicitly selected business fields enter the log.
const fields = {
  students: ["name", "email", "studentId", "department", "year", "phone"],
  attendance: ["studentId", "date", "status"],
  leaves: ["studentId", "leaveType", "fromDate", "toDate", "status", "adminRemarks"],
  announcements: ["title", "description"],
  assessments: ["studentId", "department", "year", "subject", "assessmentName", "assessmentDate", "title", "date", "maximumMarks", "obtainedMarks", "published"],
};

function snapshot(moduleName, document) {
  if (!document) return null;
  const result = {};
  for (const field of fields[moduleName] || []) {
    if (document[field] !== undefined) {
      const value = document[field];
      result[field] = field === "studentId" && value?._id ? value._id : value;
    }
  }
  return result;
}

async function recordActivity(req, { action, module: moduleName, targetId, studentId, previous, current, description }) {
  try {
    await ActivityLog.create({
      actorId: req.user.id, actorRole: req.user.role, action, module: moduleName,
      targetId, studentId: studentId || null,
      previousValue: snapshot(moduleName, previous), newValue: snapshot(moduleName, current),
      description,
    });
    return {};
  } catch {
    // The mutation has already succeeded. Report the logging failure honestly.
    console.error("Activity log could not be saved", { action, module: moduleName, targetId: String(targetId) });
    return { warning: "The change was saved, but its activity log could not be recorded." };
  }
}

module.exports = { recordActivity, snapshot };
