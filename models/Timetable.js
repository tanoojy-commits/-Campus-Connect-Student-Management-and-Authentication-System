const mongoose = require("mongoose");
const { departments } = require("../utils/departments");

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const timePattern = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
function minutes(time) {
  if (typeof time !== "string" || !timePattern.test(time)) return null;
  const [hours, mins] = time.split(":").map(Number);
  return hours * 60 + mins;
}

const timetableSchema = new mongoose.Schema({
  department: { type: String, enum: departments.map(d => d.name), required: true },
  year: { type: Number, enum: [1, 2, 3, 4], required: true },
  day: { type: String, enum: days, required: true },
  subject: { type: String, required: true, trim: true, maxlength: 160 },
  facultyName: { type: String, required: true, trim: true, maxlength: 120 },
  startTime: { type: String, required: true, match: timePattern },
  endTime: { type: String, required: true, match: timePattern },
  roomNumber: { type: String, required: true, trim: true, maxlength: 80 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "AccountRecord", required: true },
  // One value per occupied minute makes simultaneous overlapping saves conflict.
  occupiedMinutes: { type: [Number], select: false, default: undefined },
}, { timestamps: true, autoCreate: false, autoIndex: false });

timetableSchema.pre("validate", function () {
  const start = minutes(this.startTime);
  const end = minutes(this.endTime);
  if (start === null || end === null || start >= end) {
    this.invalidate("endTime", "End time must be after start time.");
    return;
  }
  this.occupiedMinutes = Array.from({ length: end - start }, (_, i) => start + i);
});
timetableSchema.index({ department: 1, year: 1, day: 1, occupiedMinutes: 1 }, { unique: true });
timetableSchema.set("toJSON", { transform: (_doc, value) => { delete value.occupiedMinutes; return value; } });

module.exports = mongoose.model("Timetable", timetableSchema, "timetables");
module.exports.days = days;
module.exports.minutes = minutes;
