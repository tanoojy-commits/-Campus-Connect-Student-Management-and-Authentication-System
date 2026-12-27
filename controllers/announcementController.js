const { isValidObjectId } = require("mongoose");
const Announcement = require("../models/Announcement");
const { recordActivity } = require("../utils/activityLog");

function validText(body) {
  return body != null && typeof body.title === "string" && body.title.trim().length > 0 && body.title.trim().length <= 160
    && typeof body.description === "string" && body.description.trim().length > 0 && body.description.trim().length <= 5000;
}

const listAnnouncements = async (_req, res, next) => {
  try {
    const data = await Announcement.find().sort({ createdAt: -1 });
    return res.json({ success: true, data });
  } catch (error) { return next(error); }
};

const getAnnouncement = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid announcement ID." });
    const data = await Announcement.findById(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: "Announcement not found." });
    return res.json({ success: true, data });
  } catch (error) { return next(error); }
};

const createAnnouncement = async (req, res, next) => {
  try {
    if (!validText(req.body)) return res.status(400).json({ success: false, message: "Provide a title (up to 160 characters) and description (up to 5000 characters)." });
    const { title, description } = req.body;
    const data = await Announcement.create({ title, description, createdBy: req.user.id });
    const result = await recordActivity(req, { action: "create", module: "announcements", targetId: data._id,
      current: data, description: "Announcement created." });
    return res.status(201).json({ success: true, data, ...result });
  } catch (error) { return next(error); }
};

const updateAnnouncement = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id) || !validText(req.body)) return res.status(400).json({ success: false, message: "Provide a valid ID, title and description." });
    const { title, description } = req.body;
    const previous = await Announcement.findById(req.params.id);
    const data = await Announcement.findByIdAndUpdate(req.params.id, { title, description }, { new: true, runValidators: true });
    if (!data) return res.status(404).json({ success: false, message: "Announcement not found." });
    const result = await recordActivity(req, { action: "update", module: "announcements", targetId: data._id,
      previous, current: data, description: "Announcement updated." });
    return res.json({ success: true, data, ...result });
  } catch (error) { return next(error); }
};

const deleteAnnouncement = async (req, res, next) => {
  try {
    if (!isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid announcement ID." });
    const data = await Announcement.findByIdAndDelete(req.params.id);
    if (!data) return res.status(404).json({ success: false, message: "Announcement not found." });
    const result = await recordActivity(req, { action: "delete", module: "announcements", targetId: data._id,
      previous: data, description: "Announcement deleted." });
    return res.json({ success: true, message: "Announcement deleted.", ...result });
  } catch (error) { return next(error); }
};

module.exports = { listAnnouncements, getAnnouncement, createAnnouncement, updateAnnouncement, deleteAnnouncement };
