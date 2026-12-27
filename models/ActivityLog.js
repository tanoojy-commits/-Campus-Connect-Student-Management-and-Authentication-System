const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema({
  actorId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
  actorRole: { type: String, enum: ["student", "admin"], required: true },
  action: { type: String, required: true },
  module: { type: String, required: true },
  targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
  studentId: { type: mongoose.Schema.Types.ObjectId, ref: "Student", default: null },
  previousValue: { type: mongoose.Schema.Types.Mixed, default: null },
  newValue: { type: mongoose.Schema.Types.Mixed, default: null },
  description: { type: String, required: true },
  timestamp: { type: Date, default: Date.now, index: true },
}, { timestamps: { createdAt: true, updatedAt: false } });

module.exports = mongoose.model("ActivityLog", activityLogSchema);
