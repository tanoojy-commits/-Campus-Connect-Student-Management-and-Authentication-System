const mongoose = require("mongoose");

const announcementSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, required: true, trim: true, maxlength: 5000 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "Student", required: true },
}, { timestamps: true });

module.exports = mongoose.model("Announcement", announcementSchema);
